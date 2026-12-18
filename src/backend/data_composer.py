from fastapi import APIRouter, HTTPException, Request
from pathlib import Path
from paths import TMP_DIR, STYLE_FILES_DIR, SUGGESTED_DATA_DIR, SAMPLES_DIR
from context import session_id_var
from request_models import DataRequest, ComposerRefineRequest as RefineRequest, HeaderRequest, LayerRequest, TickIntervalRequest
from utils import resolve_file, read_YAML_file, add_row_index_time, get_time_axis
from sonification_helpers import suggest_tick_interval, composer_play_range
import numpy as np
import pandas as pd
from pandas.api.types import is_numeric_dtype
import uuid



router = APIRouter(prefix='/data-composer')

@router.post('/get-columns/')
def get_columns(request: DataRequest):
    """Return column metadata for an uploaded CSV file.

    Args:
        request (DataRequest): The request containing the CSV file reference.

    Returns:
        dict: Column names, NaN counts, uniqueness flags, and total row count.
    """
    
    filepath = str(resolve_file(request.file_ref))
    
    df = pd.read_csv(filepath, header=0)
    
    col_info = []
    
    for col in df.columns:
        col_info.append(
            {
                'name': str(col),
                'NaNs': int(df[col].isna().sum()),
                'unique': df[col].is_unique
            }
        )
        
    return {'columns': col_info, 'total_rows': len(df.index)}

@router.post('/set-header/')
def set_header(request: HeaderRequest):
    """Set or generate CSV column headers and return invalid columns.

    Args:
        request (HeaderRequest): The CSV file reference and whether it has headers.

    Returns:
        dict: Names of columns that contain NaN values.
    """
    
    filepath = str(resolve_file(request.file_ref))
    df = pd.read_csv(filepath, header=0 if request.has_header else None)
    
    if not request.has_header:
        # Rename headers with generic names
        df.columns = [f"Column {i + 1}" for i in range(len(df.columns))]
    
    # get names of columns containing NaNs
    invalid_columns = df.columns[df.isna().any()].tolist()
    
    # Write to CSV with headers
    df.to_csv(filepath, index=False)
    
    return {'invalid_columns': invalid_columns}
    

def refine_data(request: RefineRequest):
    
    fill_methods = {
        "min": lambda x: x.min(),
        "max": lambda x: x.max(),
        "mean": lambda x: x.mean(),
        "median": lambda x: x.median(),
        "mode": lambda x: x.mode().iloc[0], # Mode returns a Series
    }
    
    # Load csv into dataframe
    filepath = str(resolve_file(request.file_ref))
    df = pd.read_csv(filepath, header=0)
    
    # Reduce df to only selected columns
    df = df[request.columns]
    
    # Ignore non-numeric columns
    numeric_cols = df.select_dtypes(include="number").columns
    
    # Apply selected NaN strategy
    if request.nan_strategy == "fill":
        for col in numeric_cols:
            if df[col].isna().any() and not df[col].isna().all():
                fill_value = fill_methods[request.fill_with](df[col])
                df[col] = df[col].fillna(fill_value)       
    elif request.nan_strategy == "interpolate":
        df[numeric_cols] = df[numeric_cols].interpolate().bfill().ffill()
    elif request.nan_strategy == "silence":
        pass # Allow STRAUSS to mask NaNs with silence
    
    # Slice to requested row range
    start, end = request.row_range
    df = df.iloc[start:end]
        
    return df
    

@router.post('/preview-refined/')
def preview_refined(request: RefineRequest):
    """Return a preview of refined Data Composer data.

    Args:
        request (RefineRequest): Columns, row range, and NaN handling settings.

    Returns:
        dict: A list of preview rows with NaNs represented as None.
    """
    
    df = refine_data(request)
    preview = df.head(request.n_preview_rows)
        
    return {
        # Convert NaNs to Python None to allow JSON encoding in response
        "rows": preview.astype(object).where(pd.notna(preview), None).to_dict(orient="records")
    }
    
    
@router.post('/save-refined/')
def save_refined(request: RefineRequest):
    """Apply Data Composer refinement settings and save the resulting CSV.

    Args:
        request (RefineRequest): Columns, row range, and NaN handling settings.

    Returns:
        dict: A file reference for the refined CSV.
    """
    
    df = refine_data(request)

    filename = f"{uuid.uuid4()}.csv"
    session_id = session_id_var.get()
    filepath = TMP_DIR / session_id / 'uploads' / filename
    file_ref = f"session:uploads:{filename}"
    
    # Write to CSV
    df.to_csv(filepath, index=False)
    
    return {"file_ref": file_ref}

@router.post('/validate-layer/')
def validate_layer(request: LayerRequest):
    """Validate that a data file and style are compatible for a Data Composer layer.

    Args:
        request (LayerRequest): The data and style file references.

    Returns:
        dict: Missing, non-numeric, and insufficient column information.
    """
    
    data_path = str(resolve_file(request.data_ref))
    style_path = str(resolve_file(request.style_ref))
    
    style = read_YAML_file(style_path)
    # Can use the row number as Time if the data has only one column
    df = add_row_index_time(pd.read_csv(data_path), style)
    
    response = {
        'missing_columns': [], # Columns mentioned in style but absent from data
        'non_numeric_columns': [], # Columns mentioned in style that contain non-numeric data
        'insufficient_columns': None, # More mappings requested than there are columns in data
    }

    for i, mapping in enumerate(style["map"]):
        # Column names specified in style file
        if "input" in mapping:
            col = mapping["input"]
            if col not in df.columns and col not in response['missing_columns']:
                response['missing_columns'].append(col)

        else:
            # No column name in style means STRAUSS maps columns in order (likely a suggested style)
            
            num_columns = len(df.columns)
            
            if i >= num_columns:
                # More mappings in style than there are columns in data
                response['insufficient_columns'] = {
                    'style': len(style['map']),
                    'data': num_columns
                }
                break
                
            elif not is_numeric_dtype(df.iloc[:, i]):
                # Flag non-numeric columns.
                # We don't do this above where input is specified because non-numeric columns are
                # greyed out in the custom style menu, so can't be written into a style file.
                response['non_numeric_columns'].append(df.columns[i])

    return response


def layer_time_range(layer: LayerRequest, align_start: bool) -> tuple[float, float] | int | None:
    """The range of a layer's time values, as placed on the shared time axis.

    Returns the number of rows instead for a layer using the row order as Time, and None for one
    with no time mapping.
    """
    style = read_YAML_file(str(resolve_file(layer.style_ref)))
    df = pd.read_csv(str(resolve_file(layer.data_ref)))

    time_axis = get_time_axis(style)
    if time_axis is None:
        return None
    if add_row_index_time(df, style) is not df:
        return len(df)

    try:
        column = df.iloc[:, time_axis] if isinstance(time_axis, int) else df[time_axis]
    except (IndexError, KeyError):
        return None
    if not is_numeric_dtype(column) or column.isna().all():
        return None

    lo, hi = float(column.min()), float(column.max())
    # 'Align start times' shifts each layer to start from 0
    return (0.0, hi - lo) if align_start else (lo, hi)


@router.post('/suggest-tick-interval/')
def suggest_ticks(request: TickIntervalRequest):
    """Suggest a round tick interval, about one tick per second, for the 'Audible ticks' option.

    Works out the time range that will be played (as generate_sonification would, given the
    'Align start times' and 'Only play where layers overlap' options) without sonifying.

    Returns:
        interval (float | None): the suggested interval, or None if there is no range to tick
        units (str): 'data' for the data's time units, or 'percent' (of the way through) if every
            layer uses the row order as Time
    """
    time_ranges, row_counts = [], []
    for layer in request.layers:
        try:
            time_range = layer_time_range(layer, request.align_start)
        except Exception:
            # e.g. a layer not set up yet. Its range can't be known, so skip it
            continue
        if isinstance(time_range, tuple):
            time_ranges.append(time_range)
        elif time_range is not None:
            row_counts.append(time_range)

    try:
        play_range = composer_play_range(time_ranges, row_counts, request.overlap_only)
    except ValueError:
        play_range = None

    units = 'data' if time_ranges else 'percent'
    if play_range is None or request.duration <= 0:
        return {'interval': None, 'units': units}

    lo, hi = play_range
    return {'interval': suggest_tick_interval(hi - lo, request.duration), 'units': units}
