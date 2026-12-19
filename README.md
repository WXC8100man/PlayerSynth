# PlayerSynth

**PlayerSynth** is a MediaWiki parser hook extension (`v1.0.0`) licensed under `GPL-2.0-or-later` that provides embedded synthesis and playback for legacy, mobile, and polyphonic ringtone/MIDI formats directly inside MediaWiki pages using client-side SoundFont synthesis (`Android.sf2`).

## Technical Overview

| Property | Specification Detail |
| :---- | :---- |
| **Version** | `1.0.0` |
| **License** | `GPL-2.0-or-later` |
| **Tag Hooks** | `<ps>` and `<psynth>` |
| **Supported Formats** | Standard MIDI (`.mid`, `.midi`, `.smf`), Mobile XMF (`.xmf`, `.mxmf`), iMelody (`.imy`), RTTTL / RTX (`.rtttl`, `.rtx`) |
| **Sound Engine** | Client-side SoundFont synthesis powered by `Android.sf2` |
| **Dedicated Namespaces** | `NS_RTTTL` (`2900`) and `NS_RTTTL_TALK` (`2901`) |
| **Foreign Namespace Integration** | Attaches cleanly to the iMelody extension's existing `NS_IMELODY` / `IMY:` namespace without conflict or redefinition |
| **TimedMediaHandler Delegation** | Automatic delegation for standard `.mid` / `.midi` files to `TimedMediaHandler` (if active); preserves direct playback for `.smf`, `.xmf`, `.mxmf`, inline scores, and non-delegated MIDI |

## Repository Structure

```
extensions/PlayerSynth/
├── .gitignore
├── LICENSE
├── README.md
├── extension.json
├── PlayerSynth.i18n.namespaces.php
├── i18n/
│   ├── en.json
│   └── qqq.json
├── includes/
│   ├── Hooks.php
│   ├── ParserTagHandler.php
│   └── RtttlConverter.php
└── modules/
    ├── ext.playerSynth.css
    ├── ext.playerSynth.js
    └── lib/
        ├── Android.sf2
        └── README.md
```

## Requirements

* **MediaWiki:** `>= 1.39.0`  
* **SoundFont File:** `Android.sf2` (or a standard General MIDI `.sf2` file) placed in `modules/lib/`

## Installation

### 1\. Deploy Extension Files

Clone or extract the repository directly into your MediaWiki `extensions/` folder:

```sh
cd /var/www/html/w/extensions
git clone https://github.com/wikimedia/mediawiki-extensions-PlayerSynth.git PlayerSynth
```

### 2\. Provision the SoundFont File

Ensure the General MIDI SoundFont `Android.sf2` is present in `modules/lib/`:

```sh
ls -lh /var/www/html/w/extensions/PlayerSynth/modules/lib/Android.sf2
```

If missing, place a valid `Android.sf2` (or compatible General MIDI `.sf2` file) into `modules/lib/`.

### 3\. Configure `LocalSettings.php`

Add the required and optional configuration settings to the end of your `LocalSettings.php` (see **Configuration** below).

### 4\. Run the Database & Extension Update Script

Execute the maintenance runner to verify canonical namespace registration and cache initialization:

```sh
php maintenance/run.php update
```

## Configuration

### Required Configuration (`LocalSettings.php`)

```php
# PlayerSynth Extension Configuration
// Load PlayerSynth Extension
wfLoadExtension( 'PlayerSynth' );

// Allow ringtone and mobile audio asset uploads
$wgEnableUploads = true;
$wgFileExtensions = array_merge( $wgFileExtensions, [
	'mid',
	'midi',
	'smf',
	'imy',
	'rtttl',
	'rtx',
	'xmf',
	'mxmf'
] );

// Configure SoundFont path (relative to docroot or web-accessible path for user-downloaded .sf2)
$wgPlayerSynthSoundFontPath = $wgUploadPath . '/soundfonts/default.sf2';
```

Optional Configuration

* **`$wgPlayerSynthDelegateToTMH`** (default: `true`): Enable or disable automatic delegation to `TimedMediaHandler` for standard `.mid` / `.midi` file embeds.

```php
// Optional: Set to false to force PlayerSynth playback for .mid / .midi files
$wgPlayerSynthDelegateToTMH = true;
```

* **Namespace IDs (`2900` / `2901`):** Registered in `PlayerSynth.i18n.namespaces.php` (`RTTTL` and `RTTTL_talk`). If namespace ID `2900` conflicts with another extension, change the IDs in `PlayerSynth.i18n.namespaces.php` and `extension.json` to an unallocated even integer (such as `2910`).

## Usage

PlayerSynth supports both `<ps>` and `<psynth>` parser tags interchangeably across four modes:

### Mode 1: General Mode (Resolving Pages & Files)

```wikitext
<!-- Resolves and renders an inline player for an uploaded MIDI -->
<ps>ClassicalPiece.mid</ps>

<!-- Plays mobile synthetic formats -->
<ps>OldPhoneRing.xmf</ps>

<!-- References page in the iMelody namespace without file upload -->
<ps>IMY:NokiaTune</ps>

<!-- References page in the RTTTL namespace (ID 2900) -->
<ps>RTTTL:AxelF</ps>
```

&nbsp;

### Mode 2: Inline iMelody Composer

```wikitext
<ps type="IMY">
BEGIN:IMELODY
VERSION:1.2
FORMAT:CLASS1.0
NAME:Scale
BEAT:120
STYLE:S1
MELODY:c1d1e1f1g1a1b1*2c2
END:IMELODY
</ps>
```

&nbsp;

### Mode 3: Multi-File Synthetic Mobile Audio Mode (SMXF)

```wikitext
<ps type="SMXF">
Fanfare.smf
OrchestralRing.xmf
CarrierAlert.mxmf
</ps>
```

&nbsp;

### Mode 4: Inline RTTTL Composer & Namespace Pages

#### Direct Inline Score

```wikitext
<ps type="rtttl">
Nokia:d=4,o=5,b=225:8e6,8d6,f#,g#,8c#6,8b,d,e,8b,8a,c#,e,2a
</ps>
```

&nbsp;

#### Dedicated Namespace Page (`RTTTL:MissionImpossible`)

Create a page in the `RTTTL:` namespace (e.g., `RTTTL:MissionImpossible`) containing the raw RTTTL string:

```
MissionImp:d=16,o=6,b=95:32d,32d#,32d,32d#,32d,32d#,32d,32d#,32d,32d,d#,e,f,8p,16f,16f#,16g,1p
```

Embed it on any standard wiki page using:

```wikitext
<ps>RTTTL:MissionImpossible</ps>
```

&nbsp;

## Packaging & Release

### Initialize Git Repository

```sh
cd extensions/PlayerSynth
git init
git checkout -b master
git add .
git commit -m "Initial commit for PlayerSynth v1.0.0"
```

### Build a Production Distribution Archive

```sh
cd ..
zip -r PlayerSynth-1.0.0.zip PlayerSynth/ \
  -x "PlayerSynth/.git/*" \
  -x "PlayerSynth/.DS_Store" \
  -x "PlayerSynth/*~" \
  -x "PlayerSynth/node_modules/*"
```

## Troubleshooting

| Issue Symptom | Underlying Cause | Solution |
| :---- | :---- | :---- |
| File upload rejected (file extension does not match MIME type or `.xmf` not allowed) | MediaWiki MIME detection or missing extension whitelist entries | Verify `$wgFileExtensions` includes the target format in `LocalSettings.php`. If MIME checks fail, append custom MIME mappings to `includes/mime.types` or set `$wgVerifyMimeType = false;` (with caution). |
| Namespace `2900` already defined error during initialization | Another extension is colliding with custom namespace ID `2900` | Adjust the namespace offset constant in `PlayerSynth.i18n.namespaces.php` and `extension.json` to an unallocated even integer (e.g., `2910`). |
| Player loads, but audio playback is silent | The client cannot fetch `Android.sf2` or CORS headers block the asset | Check browser console network requests. Ensure `$wgPlayerSynthSoundFontPath` points to a publicly readable web path and serves a valid MIME type (`audio/x-soundfont` or `application/octet-stream`). |
| `.mid` files show `TimedMediaHandler` video frame instead of PlayerSynth | `TimedMediaHandler` takes priority over generic file extensions | Set `$wgPlayerSynthDelegateToTMH = false;` in `LocalSettings.php` to force PlayerSynth's Web Audio synthesizer for standard MIDI files, or wrap embeds explicitly with `<ps type="SMXF">Filename.mid</ps>`. |

## License

This extension is licensed under **GPL-2.0-or-later**. See the `LICENSE` file for the complete license text.
