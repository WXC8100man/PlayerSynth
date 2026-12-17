<?php

namespace MediaWiki\Extension\PlayerSynth;

/**
 * Server-side helper to normalize and pre-validate RTTTL ringtone schemas.
 */
class RtttlConverter {

    /**
     * Validates and cleans raw RTTTL text.
     *
     * @param string $input
     * @return array Array containing 'valid' (bool), 'title' (string), and 'error' (string|null).
     */
    public static function validate( string $input ): array {
        $parts = explode( ':', trim( $input ) );
        if ( count( $parts ) < 3 ) {
            return [
                'valid' => false,
                'title' => '',
                'error' => 'RTTTL strings must consist of three colon-delimited sections.'
            ];
        }

        $name = trim( $parts[0] );
        $settings = trim( $parts[1] );
        $notes = trim( $parts[2] );

        if ( strlen( $name ) === 0 || strlen( $settings ) === 0 || strlen( $notes ) === 0 ) {
            return [
                'valid' => false,
                'title' => '',
                'error' => 'One or more required RTTTL sections are empty.'
            ];
        }

        return [
            'valid' => true,
            'title' => $name,
            'error' => null
        ];
    }
}