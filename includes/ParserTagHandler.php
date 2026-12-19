<?php

namespace MediaWiki\Extension\PlayerSynth;

use MediaWiki\Html\Html;
use Parser;
use PPFrame;

class ParserTagHandler {

    /**
     * Renders the <ps> tag into a synth-container DOM component.
     *
     * @param string|null $input Content inside the <ps> tags.
     * @param array $args Attributes passed to the tag.
     * @param Parser $parser
     * @param PPFrame $frame
     * @return string HTML output
     */
    public static function renderTag( ?string $input, array $args, Parser $parser, PPFrame $frame ): string {
        $parser->getOutput()->addModules( [ 'ext.playerSynth' ] );

        $rawText = trim( (string)$input );
        $format = isset( $args['type'] ) ? strtoupper( trim( $args['type'] ) ) : 'RTTTL';
        $title = isset( $args['title'] ) ? htmlspecialchars( $args['title'], ENT_QUOTES, 'UTF-8' ) : '';

        if ( !in_array( $format, [ 'RTTTL', 'IMY' ], true ) ) {
            return Html::rawElement( 'div', [ 'class' => 'error' ],
                wfMessage( 'playersynth-unsupported-format' )->escaped()
            );
        }

        $containerAttribs = [
            'class' => 'playersynth-container',
            'data-format' => $format,
            'data-title' => $title,
        ];

        if ( isset( $args['tempo'] ) && is_numeric( $args['tempo'] ) ) {
            $containerAttribs['data-tempo'] = (int)$args['tempo'];
        }

        $dataContainer = Html::element( 'pre', [
            'class' => 'playersynth-data',
            'style' => 'display:none;'
        ], $rawText );

        $uiContainer = Html::rawElement( 'div', [ 'class' => 'playersynth-ui' ],
            Html::element( 'span', [ 'class' => 'playersynth-title-label' ], $title ?: wfMessage( 'playersynth-track-title' )->text() ) .
            Html::element( 'button', [ 'type' => 'button', 'class' => 'playersynth-btn-play' ], wfMessage( 'playersynth-play' )->text() ) .
            Html::element( 'button', [ 'type' => 'button', 'class' => 'playersynth-btn-stop', 'disabled' => 'disabled' ], wfMessage( 'playersynth-stop' )->text() ) .
            Html::element( 'button', [ 'type' => 'button', 'class' => 'playersynth-btn-export' ], wfMessage( 'playersynth-download-wav' )->text() )
        );

        return Html::rawElement( 'div', $containerAttribs, $uiContainer . $dataContainer );
    }
}
