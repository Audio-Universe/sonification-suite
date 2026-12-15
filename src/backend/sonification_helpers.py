"""
The helper functions in this module are all called by the generate_sonification() function in core.py.
They all perform a specific, smaller task which is part of the larger sonification generation process.
"""

from request_models import SonificationRequest
from pathlib import Path
from utils import read_YAML_file, write_YAML_file, write_sound_to_style, is_time_series, get_time_axis
from night_sky import handle_observer
from strauss import AudioFigure

import numpy as np
import pandas as pd

TICK_DURATION = 0.04  # seconds, length of each tick
TICK_LEVEL = 0.25  # tick amplitude relative to the loudest peak of the sonification

def get_source_names(df, soni_type, layer):
    
    # Add identifier column for mapping table if necessary
    if soni_type == 'data_composer' and layer.id_column:
        source_names = df[layer.id_column].to_list()
    elif soni_type in ['constellations', 'night_sky']:
        source_names = df['display_name'].to_list()
    else:
        source_names = None
        
    return source_names

def preprocess_style(style_filepath: Path, df: pd.DataFrame, request: SonificationRequest):
    
    style_dict = read_YAML_file(style_filepath)
    
    # Replace base sound name with filepath to the sound
    style_dict = write_sound_to_style(style_dict)
        
    # Determine whether it is safe to downsample the data
    if is_time_series(df, style_dict):
            style_dict['max_notes_per_sec'] = style_dict.get('max_notes_per_sec') or 10
    
    # Overwrite any time mappings if using a custom star order for constellations
    if request.soni_type == 'constellations' and 'custom_order' in df.columns:
        for m in style_dict['map']:
            if m['output'] == 'time':
                m['input'] = 'custom_order'
                m['function'] = None # Remove any previous invert functions
                break
        
    return style_dict

def align_time_start(df: pd.DataFrame, style_dict: dict) -> pd.DataFrame:
    """Shift a layer's starting time so its earliest value is 0, keeping intervals the same.
    
    Used by Data Composer's 'Align start times' option, so layers recorded at different times
    start together on the shared time axis. Data with no time mapping is unchanged.
    """
    time_axis = get_time_axis(style_dict)
    if time_axis is None:
        return df
    
    column = df.columns[time_axis] if isinstance(time_axis, int) else time_axis
    aligned = df.copy()
    aligned[column] = aligned[column] - aligned[column].min()
    return aligned

def composer_play_range(time_ranges: list[tuple[float, float]], row_counts: list[int],
                        overlap_only: bool) -> tuple[float, float] | None:
    """The stretch of time a Data Composer sonification plays, on its shared time axis.

    Layers with time values set the range: from the earliest to the latest time value, or with
    'Only play where layers overlap', from the last layer to start to the first to finish. Layers
    using the row order as Time are stretched over the whole duration, so don't affect it, unless
    every layer uses row order: the range is then 0-100, i.e. percent of the way through, as each
    layer's rows are stretched over the duration separately.

    Args:
        time_ranges (list): (start, end) time values of each layer with time values (after any
            'Align start times' shift)
        row_counts (list): number of rows of each layer using the row order as Time
        overlap_only (bool): the 'Only play where layers overlap' option

    Returns:
        (lo, hi), or None if there is no range to play over (e.g. a single moment)

    Raises:
        ValueError: if overlap_only and the layers with time values don't overlap
    """
    if time_ranges:
        los, his = zip(*time_ranges)
        if overlap_only and len(time_ranges) > 1:
            lo, hi = max(los), min(his)
            if not hi > lo:
                raise ValueError("Layers don't overlap")
        else:
            lo, hi = min(los), max(his)
    elif row_counts and max(row_counts) > 1:
        lo, hi = 0, 100
    else:
        return None

    return (float(lo), float(hi)) if hi > lo else None

def suggest_tick_interval(span: float, duration: float) -> float:
    """A round tick interval (1 significant figure) closest to one tick per second.

    Args:
        span (float): length of the time range played, in the data's time units
        duration (float): length of the sonification in seconds
    """
    return float(f"{span / duration:.1g}")

def add_ticks(fig: AudioFigure, interval: float | None, units: str):
    """Add audible ticks marking regular steps of the figure's time axis.

    Used by Data Composer's 'Audible ticks' option. Ticks fall across the play range, i.e. the
    range left after 'Align start times' and 'Only play where layers overlap' are applied.

    Args:
        fig (AudioFigure): the figure, with all layers added
        interval (float | None): step between ticks, in the data's time units. None chooses a
            round interval closest to one tick per second (see suggest_tick_interval)
        units (str): 'data' to place ticks at round multiples of the interval in the data's time
            values (e.g. every 10 days on a date axis), or 'start' to count the interval from the
            start of the play range

    Raises:
        ValueError: with a user-facing message, if there is no time axis to tick, or the ticks
            would fall too close together
    """
    play_range = fig.get_play_range()
    if play_range is None:
        raise ValueError(
            "There's no time range to place ticks on. Check each layer has more than one data point."
        )
    lo, hi = play_range

    if interval is None:
        interval = suggest_tick_interval(hi - lo, fig.length)
    else:
        if not interval > 0:
            raise ValueError("The tick interval must be greater than 0.")
        # Check density before working out positions, so a tiny interval can't make a huge array
        if (hi - lo) / interval > fig.length / TICK_DURATION:
            raise ValueError(
                f"Ticks every {interval:g} would be too close together to hear over this time range "
                f"({lo:g} to {hi:g}). Try a larger interval."
            )
    if units == 'start':
        n_ticks = int(np.floor((hi - lo) / interval * (1 + 1e-9))) + 1
        interval = lo + interval * np.arange(n_ticks)

    fig.add_ticks(interval, duration=TICK_DURATION, level=TICK_LEVEL)

    # Checks the final tick spacing
    try:
        fig.get_tick_times()
    except ValueError:
        raise ValueError("These ticks would be too close together to hear. Try a larger interval.")

def place_on_dome(observer_info: dict, style: dict, kwargs: dict, audio_system: str):
    
    # First, get position of object relative to observer
    position_info = handle_observer(observer_info)
    
    # Add fixed values to kwargs
    if audio_system == 'stereo':
        # Use pan
        kwargs['fix_pan'] = position_info['STRAUSS_inputs']['pan']
    elif audio_system in ['5.1', '7.1']:
        # Use Azimuth and Polar
        for param in ['azimuth', 'polar']:
            kwargs[f'fix_{param}'] = position_info['STRAUSS_inputs'][param]
    else:
        raise ValueError("Place on Dome feature not available for mono audio")
    
    # Get altitude and azimuth values in degrees to send to the frontend to display    
    alt_az = [position_info['display_values'][value] for value in ['altitude', 'azimuth']]
    
    # Finally, remove any existing spatial mappings from style, and rewrite to kwargs
    style['map'] = [mapping for mapping in style['map'] 
                        if mapping['output'] not in ['azimuth', 'polar', 'pan']]

    kwargs['style'] = str(write_YAML_file(style))
    
    return alt_az

def write_mapping_table(fig: AudioFigure, style_dict: dict, soni_type: str, observer: dict | None, df: pd.DataFrame, layer_index: int, session_dir: Path):
    # Get the mapping table(s)
    source_name = 'source_0' if style_dict['sources'].lower() == 'objects' else None
    table: pd.DataFrame = fig.get_table(name=f'sonification_{layer_index}', source=source_name)
    
    # if we are sonifying star data, add star names in mapping table
    if soni_type in ['constellations', 'night_sky']:
        table.rename(columns={'Source': 'Star Name'}, inplace=True)
        # Add Hipparcos IDs
        table['HIP'] = table['Star Name'].map(
            df.set_index('display_name')['hip']
        )
        
        # Move the column next to display name
        cols = list(table.columns)
        cols.remove(('HIP', ''))
        cols.insert(cols.index(('Star Name', '')) + 1, ('HIP', ''))
        table = table[cols]
        
    if observer:
        fixed_table = fig.get_fixed_table(name=f'sonification_{layer_index}', source=source_name)
        # Add each fixed parameter as a column in main mapping table
        for _, row in fixed_table.iterrows():
            parameter = row['parameter']
            value = row['value']
            unit = row['unit']
            unit_header = f'[{unit}]' if unit else ''
            table[(parameter, unit_header)] = value
    
    # Save mapping table to CSV
    table_path = session_dir / f'mapping_table_{layer_index}.csv'
    table.to_csv(table_path, index=False)