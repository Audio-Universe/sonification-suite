from pathlib import Path

import pandas as pd
import pytest

import sonification_helpers as helpers
from request_models import LayerRequest, SonificationRequest


def test_get_source_names_returns_ids_only_for_supported_data_types():
    frame = pd.DataFrame({"hip": [1, 2], "display_name": ["A", "B"]})

    assert helpers.get_source_names(frame, "constellations", LayerRequest(
        data_ref="data", style_ref="style"
    )) == ["A", "B"]
    assert helpers.get_source_names(
        frame,
        "data_composer",
        LayerRequest(data_ref="data", style_ref="style", id_column="hip"),
    ) == [1, 2]
    assert helpers.get_source_names(frame, "light_curves", LayerRequest(
        data_ref="data", style_ref="style"
    )) is None


def test_align_time_start_shifts_time_column_to_zero_keeping_intervals():
    frame = pd.DataFrame({"time": [1472.5, 1473.0, 1475.5], "flux": [3.0, 2.0, 1.0]})

    # Time given by column name
    aligned = helpers.align_time_start(
        frame, {"map": [{"input": "time", "output": "time"}, {"input": "flux", "output": "pitch"}]}
    )
    assert aligned["time"].tolist() == [0.0, 0.5, 3.0]
    assert aligned["flux"].tolist() == [3.0, 2.0, 1.0]
    assert frame["time"].tolist() == [1472.5, 1473.0, 1475.5]  # input left unchanged

    # Time given by position in the map (no input), as in the built-in Data Composer styles
    by_position = helpers.align_time_start(
        frame, {"map": [{"output": "time_evo"}, {"output": "cutoff"}]}
    )
    assert by_position["time"].tolist() == [0.0, 0.5, 3.0]

    # No time mapping: unchanged
    untimed = helpers.align_time_start(frame, {"map": [{"input": "flux", "output": "pitch"}]})
    assert untimed.equals(frame)


def test_preprocess_style_adds_note_limit_and_custom_constellation_order(
    monkeypatch, tmp_path
):
    style_path = tmp_path / "style.yml"
    style_path.write_text("placeholder")
    style = {
        "generator": {"preset": "Example"},
        "map": [{"output": "time", "function": "invert"}],
    }
    monkeypatch.setattr(helpers, "read_YAML_file", lambda path: style)
    monkeypatch.setattr(helpers, "write_sound_to_style", lambda value: value)
    monkeypatch.setattr(helpers, "is_time_series", lambda df, value: True)
    request = SonificationRequest(
        soni_type="constellations",
        layers=[{"data_ref": "data", "style_ref": "style"}],
        duration=5,
        system="stereo",
        data_name="example",
        observer=None,
    )
    frame = pd.DataFrame({"custom_order": [2, 1]})

    result = helpers.preprocess_style(style_path, frame, request)

    assert result["max_notes_per_sec"] == 10
    assert result["map"] == [
        {"output": "time", "function": None, "input": "custom_order"}
    ]


def test_place_on_dome_maps_stereo_position_and_removes_spatial_mappings(
    monkeypatch, tmp_path
):
    monkeypatch.setattr(
        helpers,
        "handle_observer",
        lambda observer: {
            "STRAUSS_inputs": {"pan": 0.25, "azimuth": 30, "polar": 60},
            "display_values": {"altitude": 45, "azimuth": 30},
        },
    )
    monkeypatch.setattr(helpers, "write_YAML_file", lambda style: tmp_path / "style.yml")
    style = {
        "map": [
            {"output": "pan"},
            {"output": "pitch"},
            {"output": "azimuth"},
        ]
    }
    kwargs = {}

    result = helpers.place_on_dome(
        {"latitude": 0}, style, kwargs, "stereo"
    )

    assert result == [45, 30]
    assert kwargs["fix_pan"] == 0.25
    assert style["map"] == [{"output": "pitch"}]
    assert kwargs["style"] == str(tmp_path / "style.yml")


def test_place_on_dome_rejects_mono(monkeypatch):
    monkeypatch.setattr(
        helpers,
        "handle_observer",
        lambda observer: {
            "STRAUSS_inputs": {"pan": 0.5},
            "display_values": {"altitude": 45, "azimuth": 30},
        },
    )
    with pytest.raises(
        ValueError, match="Place on Dome feature not available for mono audio"
    ):
        helpers.place_on_dome(
            {"latitude": 0}, {"map": []}, {}, "mono"
        )


def test_write_mapping_table_writes_table_to_session_directory(tmp_path):
    class FakeFigure:
        def get_table(self, name, source):
            assert name == "sonification_1"
            assert source == "source_0"
            return pd.DataFrame({"value": [1]})

    helpers.write_mapping_table(
        FakeFigure(),
        {"sources": "objects", "map": []},
        "light_curves",
        None,
        pd.DataFrame(),
        1,
        Path(tmp_path),
    )

    assert pd.read_csv(tmp_path / "mapping_table_1.csv").to_dict("list") == {
        "value": [1]
    }


class _TickFigure:
    """Stands in for an AudioFigure, recording the ticks asked for"""

    def __init__(self, play_range, length=10.0, spacing_ok=True):
        self.play_range = play_range
        self.length = length
        self.spacing_ok = spacing_ok
        self.ticks = None

    def get_play_range(self):
        return self.play_range

    def add_ticks(self, increment=None, duration=0.04, level=0.25):
        self.ticks = increment

    def get_tick_times(self):
        if not self.spacing_ok:
            raise ValueError("too close")


def test_add_ticks_in_data_units_passes_interval_through():
    fig = _TickFigure((3.0, 47.0))
    helpers.add_ticks(fig, 10.0, "data")
    assert fig.ticks == 10.0


def test_add_ticks_from_start_counts_interval_from_play_range_start():
    fig = _TickFigure((3.0, 47.0))
    helpers.add_ticks(fig, 10.0, "start")
    assert list(fig.ticks) == [3.0, 13.0, 23.0, 33.0, 43.0]

    # Tick on the end of the range is kept
    fig = _TickFigure((3.0, 43.0))
    helpers.add_ticks(fig, 10.0, "start")
    assert list(fig.ticks) == [3.0, 13.0, 23.0, 33.0, 43.0]


def test_add_ticks_suggests_interval_when_none_given():
    # 0-30 over 10 s: one tick per ~second is every 3
    fig = _TickFigure((0.0, 30.0))
    helpers.add_ticks(fig, None, "data")
    assert fig.ticks == 3.0


@pytest.mark.parametrize(
    "span, duration, expected",
    [(33.45, 10, 3.0), (0.0123, 10, 0.001), (960, 10, 100.0), (1.0, 1.0, 1.0)],
)
def test_suggest_tick_interval_rounds_to_one_significant_figure(span, duration, expected):
    assert helpers.suggest_tick_interval(span, duration) == pytest.approx(expected)


@pytest.mark.parametrize(
    "fig, interval, message",
    [
        (_TickFigure(None), 1.0, "no time range"),
        (_TickFigure((0.0, 1e6)), 1e-3, "too close"),
        (_TickFigure((0.0, 1.0), spacing_ok=False), 0.5, "too close"),
        (_TickFigure((0.0, 1.0)), 0.0, "greater than 0"),
    ],
)
def test_add_ticks_rejects_unusable_ticks(fig, interval, message):
    with pytest.raises(ValueError, match=message):
        helpers.add_ticks(fig, interval, "data")


@pytest.mark.parametrize(
    "time_ranges, row_counts, overlap_only, expected",
    [
        # Row-numbered layers don't stretch the range of layers with time values
        ([(131.0, 165.0)], [50], False, (131.0, 165.0)),
        ([(0.0, 10.0), (5.0, 15.0)], [50], False, (0.0, 15.0)),
        ([(0.0, 10.0), (5.0, 15.0)], [50], True, (5.0, 10.0)),
        # Only row-numbered layers: percent of the way through
        ([], [11, 51], False, (0.0, 100.0)),
        ([], [11, 51], True, (0.0, 100.0)),
        ([], [50], False, (0.0, 100.0)),
        # Nothing to play over
        ([], [], False, None),
        ([(3.0, 3.0)], [], False, None),
        ([], [1], False, None),
    ],
)
def test_composer_play_range(time_ranges, row_counts, overlap_only, expected):
    assert helpers.composer_play_range(time_ranges, row_counts, overlap_only) == expected


def test_composer_play_range_rejects_layers_that_dont_overlap():
    with pytest.raises(ValueError):
        helpers.composer_play_range([(0.0, 1.0), (2.0, 3.0)], [], True)
