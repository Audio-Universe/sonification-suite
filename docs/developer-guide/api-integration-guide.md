# API Integration Guide

This guide is for developers integrating the Sonification Suite with external
software, such as planetarium applications. It describes the HTTP workflow for
turning a dataset into audio and retrieving the result. For the complete list
of routes and their interactive schemas, see the [API Reference](api-reference.md).

## API base URL

The deployed API is available at:

```text
https://sonificationsuite.ncl.ac.uk/api/v1
```

The interactive API documentation for that deployment is at
[`/api/v1/docs`](https://sonificationsuite.ncl.ac.uk/api/v1/docs). A locally
running backend normally uses `http://localhost:8000` as its base URL (without
the `/api/v1` prefix). If you run another deployment, use the base URL provided
by its operator.

Routes shown below are relative to the base URL. They use JSON for request and
response bodies unless noted otherwise. The API is versioned by its deployment
path; check the deployed OpenAPI documentation before relying on a particular
route or schema.

## Typical integration flow

At a high level, an external client:

1. Starts a session and retains the session cookie.
2. Selects data and a style, or uploads its own.
3. Requests a sonification using the data and style file references.
4. Fetches the returned audio file and optionally synchronizes visuals using
   the generated mapping information.

### 1. Start a session

Call `GET /core/session/` before making requests that create or use
session-specific files. The response includes a `session_id`, and the server
sets a `session_id` cookie. Keep and send that cookie on subsequent requests:
the cookie identifies the temporary workspace in which uploaded data and
generated files are stored.

Use an HTTP client with a cookie jar. For example, Python's `requests.Session`
retains cookies automatically:

```python
import requests

api = requests.Session()
base_url = "https://sonificationsuite.ncl.ac.uk/api/v1"

response = api.get(f"{base_url}/core/session/")
response.raise_for_status()
session_id = response.json()["session_id"]
```

Do not pass the session ID as an ad hoc header; the API associates the
workspace through the cookie.

### 2. Choose data and a style

For built-in sonification types, list the suggested data and styles:

```python
soni_type = "constellations"

data_response = api.get(
    f"{base_url}/core/suggested-data/{soni_type}/"
)
data_response.raise_for_status()
datasets = data_response.json()

style_response = api.get(f"{base_url}/core/styles/{soni_type}")
style_response.raise_for_status()
styles = style_response.json()
```

These endpoints return metadata and `file_ref` values, not the contents of the
files. Use a returned `file_ref` when generating the sonification, and keep it
with the same session cookie. Do not construct file references from server
paths. The available data types and their inputs differ; the `/core/get-inputs/`
and `/core/get-outputs/` endpoints describe parameters available for custom
mappings. See the [API Reference](api-reference.md) for their query parameters.

### Get data by sonification type

The Suite has type-specific endpoints for searching or generating astronomy
data. Each workflow below ends with a session-scoped `data_ref`. Retrieve a
style for the same `soni_type` from `GET /core/styles/{soni_type}`, then pass
that style's `file_ref` as `style_ref` in the common
`POST /core/generate-sonification/` request described in
[Generate the sonification](#4-generate-the-sonification). Use the exact
underscore-style type identifiers shown below. The examples select the first
result or style to keep the code concise; a production integration should
check for empty results and let users choose the observation and style.

#### Light curves

Light curves are time-series observations (time and flux) from the Kepler, K2,
and TESS missions. Search by a SIMBAD-resolvable star name or identifier using
`POST /light-curves/search-lightcurves/`. The `filters.mission` object selects
which missions to include. The response contains a `results` array; each
result's `dataURI` identifies an observation to download.

```python
soni_type = "light_curves"
search_response = api.post(
    f"{base_url}/light-curves/search-lightcurves/",
    json={
        "star_name": "Kepler-7",
        "filters": {
            "mission": {"TESS": True, "Kepler": True, "K2": True}
        },
    },
)
search_response.raise_for_status()
observations = search_response.json()["results"]
if not observations:
    raise RuntimeError("No matching light-curve observations were found.")
observation = observations[0]

select_response = api.post(
    f"{base_url}/light-curves/select-lightcurve/",
    json={"data_uri": observation["dataURI"]},
)
select_response.raise_for_status()
data_ref = select_response.json()["file_ref"]
data_name = "Kepler-7"

styles_response = api.get(f"{base_url}/core/styles/{soni_type}")
styles_response.raise_for_status()
style_ref = styles_response.json()[0]["file_ref"]
```

Choose an observation from the search results rather than assuming the first
one is best for your use case. The API's search depends on external SIMBAD and
MAST services and can return an error or take time. If using a custom light
curve instead, upload a CSV with time and flux columns as described in
[Upload your own data](#3-upload-your-own-data-optional); select a style whose
mappings match those columns. For this type, time is generally mapped to
sonification time and flux to an evolving sound property.

Use `soni_type`, `data_ref`, `data_name`, and `style_ref` above in the common
generation request.

#### Constellations

The built-in star catalogue and constellation/asterism patterns are available
from `GET /constellations/list/`. To prepare a dataset for sonification,
submit a selected pattern to `POST /constellations/save-refined/`. This creates
a CSV in the current session and returns its `file_ref`. `stick_figure: true`
selects the stars forming the pattern; for an official constellation, you can
instead set `stick_figure: false` and provide `n_stars` to select the brightest
stars within its boundary. Boundary selection is not available for asterisms.

```python
soni_type = "constellations"
patterns_response = api.get(f"{base_url}/constellations/list/")
patterns_response.raise_for_status()
pattern_name = patterns_response.json()["constellations"][0]

data_response = api.post(
    f"{base_url}/constellations/save-refined/",
    json={"name": pattern_name, "stick_figure": True},
)
data_response.raise_for_status()
data_ref = data_response.json()["file_ref"]
data_name = pattern_name

styles_response = api.get(f"{base_url}/core/styles/{soni_type}")
styles_response.raise_for_status()
style_ref = styles_response.json()[0]["file_ref"]
```

Use the returned references in the common generation request. If your
application needs to show the same pattern visually, the constellation data
endpoint can also return plotting data; see the interactive API documentation.

#### Night sky

Generate a star dataset for a particular observing location, time, and facing
direction with `POST /night-sky/get-stars/`. Latitude and longitude are in
degrees. `facing` must be one of the compass points from `N` through `NNW`;
`date_time` must use `YYYY-MM-DD HH:MM:SS`. The service interprets that local
date and time using the time zone at the supplied coordinates. The generated
dataset contains stars above the horizon and returns a session-scoped
`file_ref`.

```python
soni_type = "night_sky"
location_name = "Newcastle"
stars_response = api.post(
    f"{base_url}/night-sky/get-stars/",
    json={
        "latitude": 54.9783,
        "longitude": -1.6178,
        "facing": "S",
        "date_time": "2026-12-16 21:00:00",
    },
)
stars_response.raise_for_status()
data_ref = stars_response.json()["file_ref"]
data_name = f"Night sky over {location_name}"

styles_response = api.get(f"{base_url}/core/styles/{soni_type}")
styles_response.raise_for_status()
style_ref = styles_response.json()[0]["file_ref"]
```

Optionally reduce the number of stars by apparent magnitude before
sonification with `POST /night-sky/refine-stars/`, sending
`{"file_ref": data_ref, "maglim": 4.0}`; use the returned `file_ref` instead.
Then use the type, data reference, name, and style reference in the common
generation request. The chosen style controls how star properties such as
magnitude, colour, altitude, and azimuth map to sound.

### 3. Upload your own data (optional)

To use a caller-provided CSV, send it as multipart form data to
`POST /core/upload-data/`. The multipart file field is `file`; `soni_type` is
an optional form field. Keep the returned `file_ref` for the generation
request:

```python
with open("observations.csv", "rb") as csv_file:
    upload_response = api.post(
        f"{base_url}/core/upload-data/",
        files={"file": ("observations.csv", csv_file, "text/csv")},
        data={"soni_type": "data_composer"},
    )
upload_response.raise_for_status()
uploaded = upload_response.json()
data_ref = uploaded["file_ref"]
```

CSV uploads are subject to server-side validation and session storage limits.
The columns and values must be suitable for the chosen style's mappings.
For multi-layer sonifications, the request can include more than one layer;
each layer has its own data and style references.

### 4. Generate the sonification

Send `POST /core/generate-sonification/` with a JSON body. A layer requires
`data_ref` and `style_ref`; `id_column` and `volume` are optional. The
top-level `soni_type`, `duration`, `system`, `data_name`, and `observer` fields
are required. `system` can be `mono`, `stereo`, `5.1`, or `7.1`; `observer` may
be `null` when no observer positioning is needed.

For example, using entries returned by the two list endpoints above:

```python
request_body = {
    "soni_type": soni_type,
    "layers": [
        {
            "data_ref": datasets[0]["file_ref"],
            "style_ref": styles[0]["file_ref"],
            "volume": 1.0,
        }
    ],
    "duration": 30,
    "system": "stereo",
    "data_name": datasets[0]["name"],
    "observer": None,
}

generate_response = api.post(
    f"{base_url}/core/generate-sonification/",
    json=request_body,
)
generate_response.raise_for_status()
audio_ref = generate_response.json()["file_ref"]
```

The example assumes the selected data and style lists are non-empty and that
the chosen style is compatible with the dataset. Use a mapping that assigns a
data input to time; incompatible mappings or malformed data will be rejected
or fail to produce the intended sonification. The current backend limits a
sonification to 120 seconds; duration constraints and supported features may
also depend on the selected type and number of layers.

### 5. Fetch the audio

The generation response contains a `file_ref`, not audio bytes. Retrieve the
audio from `GET /core/audio/{file_ref}` using the same session cookie. The
endpoint returns an audio file; choose the format using `audio_format`
(currently `wav` by default, with `mp3` also supported). The `name` query
parameter supplies the download/display name.

```python
audio_response = api.get(
    f"{base_url}/core/audio/{audio_ref}",
    params={"name": "sonification", "audio_format": "wav"},
    stream=True,
)
audio_response.raise_for_status()

with open("sonification.wav", "wb") as output:
    for chunk in audio_response.iter_content(chunk_size=64 * 1024):
        if chunk:
            output.write(chunk)
```

For download behavior, the audio endpoint also accepts `download=true`. The
`/core/download/{file_ref}` route is another download endpoint. File references
are scoped to the session; they are not permanent public URLs.

## Synchronizing audio with visuals

For applications that need to time visual events to the audio, use the mapping
table CSV, which relates source data rows or identifiers to their position in
the sonification. The backend currently writes one file per layer to the
session workspace, named `mapping_table_0.csv`, `mapping_table_1.csv`, and so
on (layer indexes start at zero). The generation response does not return
these file references; with the same session cookie, retrieve a table using
`GET /core/download/session:mapping_table_0.csv` for the first layer. This
filename convention reflects the current implementation, so verify it against
the deployed API before depending on it.

To request a spectrogram, send
`POST /core/generate-spectrogram/` with JSON `{"file_ref": audio_ref}`. The
response contains an `image` field with a base64-encoded PNG. The generation
response also includes `alt_az` when applicable (otherwise it is `null`); use
the documented response for the selected sonification type rather than
assuming every type returns the same positional metadata.

## Browser integrations and CORS

The API uses a cookie to associate requests with a session. In a browser,
requests must include credentials (for example, `fetch` with
`credentials: "include"`), and the server must allow the integrating
application's origin through CORS with credentials enabled. The current
backend configuration allows the Suite's local development origins; it does
not automatically allow arbitrary third-party website origins. A browser
integration therefore needs an operator-approved CORS configuration. A
server-side integration avoids browser CORS restrictions, but should still
retain the session cookie.

Use HTTPS in production. The session cookie is configured as secure,
HttpOnly, and `SameSite=None`; browser third-party-cookie policies may also
affect cross-site integrations. Do not expose the session cookie to page
scripts or share one session across unrelated users.

## Errors and operational considerations

- Check the HTTP status code for every response. FastAPI validation failures
  commonly return `422`; application errors include a `detail` field. External
  data providers or processing failures can also result in service errors.
- Keep requests and returned file references within the session that created
  them. Start a new session when beginning a separate user's workflow.
- Treat uploaded data, intermediate files, and generated audio as temporary.
  Session storage is cleaned up by the service; download or copy any output
  that must be retained.
- Do not assume processing is instantaneous. Searching external astronomy
  catalogues and generating audio may take time; set suitable client timeouts
  and surface failures to the user.
- Respect the deployed service's limits and terms. The interactive OpenAPI
  documentation is the source of truth for the deployment you are calling.

## Further reading

- [Interactive API Reference](api-reference.md)
- [System Architecture](architecture.md)
- [User Guide](../help/user-guide.md)
- [Data Composer Guide](../help/data-composer.md)
