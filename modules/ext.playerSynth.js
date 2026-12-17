( function ( mw, $ ) {
	'use strict';

	/**
	 * PlayerEngine provides client-side parsing and Web Audio synthesis
	 * for RTTTL strings and iMelody (.imy) streams.
	 */
	class PlayerEngine {
		constructor() {
			this.audioCtx = null;
			this.activeNodes = [];
			this.stopRequested = false;
		}

		getAudioContext() {
			if ( !this.audioCtx ) {
				const AudioContext = window.AudioContext || window.webkitAudioContext;
				this.audioCtx = new AudioContext();
			}
			if ( this.audioCtx.state === 'suspended' ) {
				this.audioCtx.resume();
			}
			return this.audioCtx;
		}

		noteToFrequency( note, octave ) {
			const notes = {
				'C': 261.63, 'C#': 277.18, 'D': 293.66, 'D#': 311.13,
				'E': 329.63, 'F': 349.23, 'F#': 369.99, 'G': 392.00,
				'G#': 415.30, 'A': 440.00, 'A#': 466.16, 'B': 493.88
			};
			const base = notes[ note.toUpperCase() ];
			if ( !base ) {
				return 0;
			}
			return base * Math.pow( 2, octave - 4 );
		}

		parseRTTTL( rtttlString ) {
			const parts = rtttlString.split( ':' );
			if ( parts.length < 3 ) {
				throw new Error( 'Invalid RTTTL format' );
			}

			let defaultDuration = 4;
			let defaultOctave = 6;
			let bpm = 63;

			const settings = parts[ 1 ].split( ',' );
			for ( let i = 0; i < settings.length; i++ ) {
				const pair = settings[ i ].trim().split( '=' );
				if ( pair.length === 2 ) {
					const k = pair[ 0 ].trim().toLowerCase();
					const v = parseInt( pair[ 1 ].trim(), 10 );
					if ( k === 'd' ) defaultDuration = v;
					if ( k === 'o' ) defaultOctave = v;
					if ( k === 'b' ) bpm = v;
				}
			}

			const beatSeconds = 60 / bpm;
			const notes = [];
			const tokens = parts[ 2 ].split( ',' );

			for ( let i = 0; i < tokens.length; i++ ) {
				const match = tokens[ i ].trim().match( /^(\d+)?([a-gA-GpP]#?)([\.]*)(\d+)?/ );
				if ( !match ) continue;

				const d = match[ 1 ] ? parseInt( match[ 1 ], 10 ) : defaultDuration;
				const noteName = match[ 2 ].toUpperCase();
				const isDotted = match[ 3 ] === '.';
				const o = match[ 4 ] ? parseInt( match[ 4 ], 10 ) : defaultOctave;

				let duration = ( 4 / d ) * beatSeconds;
				if ( isDotted ) {
					duration *= 1.5;
				}

				const freq = ( noteName === 'P' ) ? 0 : this.noteToFrequency( noteName, o );
				notes.push( { freq: freq, duration: duration } );
			}

			return notes;
		}

		parseIMelody( imyString ) {
			const notes = [];
			let bpm = 120;
			let currentOctave = 4;
			let defaultDuration = 4;

			const lines = imyString.split( /\r?\n/ );
			for ( let l = 0; l < lines.length; l++ ) {
				const line = lines[ l ].trim();
				if ( line.toUpperCase().startsWith( 'BEAT:' ) ) {
					const bVal = parseInt( line.substring( 5 ).trim(), 10 );
					if ( !isNaN( bVal ) && bVal > 0 ) bpm = bVal;
				}
			}

			const beatSeconds = 60 / bpm;
			const melodyIndex = imyString.toUpperCase().indexOf( 'MELODY:' );
			const melodyData = melodyIndex !== -1 ? imyString.substring( melodyIndex + 7 ) : imyString;

			let i = 0;
			while ( i < melodyData.length ) {
				const char = melodyData[ i ];
				if ( char === '*' ) {
					i++;
					if ( i < melodyData.length ) {
						const oct = parseInt( melodyData[ i ], 10 );
						if ( !isNaN( oct ) ) currentOctave = oct;
					}
				} else if ( char === 'r' || char === 'R' ) {
					notes.push( { freq: 0, duration: ( 4 / defaultDuration ) * beatSeconds } );
				} else if ( /[a-gA-G]/.test( char ) ) {
					let n = char.toUpperCase();
					i++;
					if ( i < melodyData.length && ( melodyData[ i ] === '#' || melodyData[ i ] === 'b' ) ) {
						n += melodyData[ i ];
						i++;
					}
					let durMod = 1;
					if ( i < melodyData.length && melodyData[ i ] === ':' ) {
						durMod = 2; // extended modifier placeholder
						i++;
					}
					const f = this.noteToFrequency( n, currentOctave );
					notes.push( { freq: f, duration: ( 4 / defaultDuration ) * beatSeconds * durMod } );
					continue;
				}
				i++;
			}
			return notes;
		}

		async play( sequence, onComplete ) {
			this.stop();
			this.stopRequested = false;
			const ctx = this.getAudioContext();
			let now = ctx.currentTime + 0.05;

			for ( let i = 0; i < sequence.length; i++ ) {
				if ( this.stopRequested ) break;
				const item = sequence[ i ];

				if ( item.freq > 0 ) {
					const osc = ctx.createOscillator();
					const gain = ctx.createGain();

					osc.type = 'square';
					osc.frequency.setValueAtTime( item.freq, now );

					gain.gain.setValueAtTime( 0.2, now );
					gain.gain.setValueAtTime( 0.2, now + item.duration * 0.9 );
					gain.gain.exponentialRampToValueAtTime( 0.0001, now + item.duration );

					osc.connect( gain );
					gain.connect( ctx.destination );

					osc.start( now );
					osc.stop( now + item.duration );
					this.activeNodes.push( osc );
				}
				now += item.duration;
			}

			const totalTime = ( now - ctx.currentTime ) * 1000;
			setTimeout( () => {
				this.stop();
				if ( typeof onComplete === 'function' ) onComplete();
			}, Math.max( 0, totalTime ) );
		}

		stop() {
			this.stopRequested = true;
			for ( let i = 0; i < this.activeNodes.length; i++ ) {
				try {
					this.activeNodes[ i ].stop();
					this.activeNodes[ i ].disconnect();
				} catch ( e ) {}
			}
			this.activeNodes = [];
		}

		exportWav( sequence ) {
			const sampleRate = 44100;
			let totalDuration = 0;
			for ( let i = 0; i < sequence.length; i++ ) {
				totalDuration += sequence[ i ].duration;
			}

			const totalSamples = Math.floor( totalDuration * sampleRate );
			const buffer = new Float32Array( totalSamples );
			let offset = 0;

			for ( let i = 0; i < sequence.length; i++ ) {
				const item = sequence[ i ];
				const sampleCount = Math.floor( item.duration * sampleRate );
				if ( item.freq > 0 ) {
					const period = sampleRate / item.freq;
					for ( let s = 0; s < sampleCount; s++ ) {
						buffer[ offset + s ] = ( ( s % period ) < ( period / 2 ) ) ? 0.3 : -0.3;
					}
				}
				offset += sampleCount;
			}

			return this.encodeWAV( buffer, sampleRate );
		}

		encodeWAV( samples, sampleRate ) {
			const buffer = new ArrayBuffer( 44 + samples.length * 2 );
			const view = new DataView( buffer );

			const writeString = ( v, offset, str ) => {
				for ( let i = 0; i < str.length; i++ ) {
					v.setUint8( offset + i, str.charCodeAt( i ) );
				}
			};

			writeString( view, 0, 'RIFF' );
			view.setUint32( 4, 36 + samples.length * 2, true );
			writeString( view, 8, 'WAVE' );
			writeString( view, 12, 'fmt ' );
			view.setUint32( 16, 16, true );
			view.setUint16( 20, 1, true );
			view.setUint16( 22, 1, true );
			view.setUint32( 24, sampleRate, true );
			view.setUint32( 28, sampleRate * 2, true );
			view.setUint16( 32, 2, true );
			view.setUint16( 34, 16, true );
			writeString( view, 36, 'data' );
			view.setUint32( 40, samples.length * 2, true );

			let index = 44;
			for ( let i = 0; i < samples.length; i++ ) {
				let s = Math.max( -1, Math.min( 1, samples[ i ] ) );
				view.setInt16( index, s < 0 ? s * 0x8000 : s * 0x7FFF, true );
				index += 2;
			}
			return new Blob( [ view ], { type: 'audio/wav' } );
		}
	}

	$( function () {
		const engine = new PlayerEngine();

		$( '.playersynth-container' ).each( function () {
			const $container = $( this );
			const format = $container.data( 'format' );
			const rawData = $container.find( '.playersynth-data' ).text().trim();
			const $btnPlay = $container.find( '.playersynth-btn-play' );
			const $btnStop = $container.find( '.playersynth-btn-stop' );
			const $btnExport = $container.find( '.playersynth-btn-export' );

			let sequence = null;

			function getParsedSequence() {
				if ( !sequence ) {
					if ( format === 'IMY' ) {
						sequence = engine.parseIMelody( rawData );
					} else {
						sequence = engine.parseRTTTL( rawData );
					}
				}
				return sequence;
			}

			$btnPlay.on( 'click', function () {
				try {
					const seq = getParsedSequence();
					$btnPlay.prop( 'disabled', true );
					$btnStop.prop( 'disabled', false );
					engine.play( seq, function () {
						$btnPlay.prop( 'disabled', false );
						$btnStop.prop( 'disabled', true );
					} );
				} catch ( e ) {
					mw.notify( mw.msg( 'playersynth-invalid-data' ), { type: 'error' } );
				}
			} );

			$btnStop.on( 'click', function () {
				engine.stop();
				$btnPlay.prop( 'disabled', false );
				$btnStop.prop( 'disabled', true );
			} );

			$btnExport.on( 'click', function () {
				try {
					const seq = getParsedSequence();
					const blob = engine.exportWav( seq );
					const url = URL.createObjectURL( blob );
					const a = document.createElement( 'a' );
					a.href = url;
					a.download = ( $container.data( 'title' ) || 'melody' ) + '.wav';
					document.body.appendChild( a );
					a.click();
					document.body.removeChild( a );
					URL.revokeObjectURL( url );
				} catch ( e ) {
					mw.notify( mw.msg( 'playersynth-invalid-data' ), { type: 'error' } );
				}
			} );
		} );
	} );

}( mediaWiki, jQuery ) );