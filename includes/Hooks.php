<?php

namespace MediaWiki\Extension\PlayerSynth;

use OutputPage;
use Parser;
use Skin;

class Hooks {

    /**
     * Registers the <ps> tag with the MediaWiki parser.
     *
     * @param Parser $parser
     * @return bool
     */
    public static function onParserFirstCallInit( Parser $parser ): bool {
        $parser->setHook( 'ps', [ ParserTagHandler::class, 'renderTag' ] );
        return true;
    }

    /**
     * Loads the frontend ResourceLoader module on relevant display contexts.
     * Specifically checks for RTTTL namespace (2900) or File namespace pages with .imy extensions.
     *
     * @param OutputPage $out
     * @param Skin $skin
     * @return void
     */
    public static function onBeforePageDisplay( OutputPage $out, Skin $skin ): void {
        $title = $out->getTitle();
        if ( !$title ) {
            return;
        }

        $shouldLoad = false;

        // Automatically load for RTTTL namespace (2900)
        if ( defined( 'NS_RTTTL' ) && $title->getNamespace() === NS_RTTTL ) {
            $shouldLoad = true;
        }

        // Check if viewing an uploaded .imy file page in NS_FILE
        if ( $title->getNamespace() === NS_FILE ) {
            $extension = strtolower( pathinfo( $title->getText(), PATHINFO_EXTENSION ) );
            if ( $extension === 'imy' || $extension === 'rtttl' ) {
                $shouldLoad = true;
            }
        }

        if ( $shouldLoad ) {
            $out->addModules( 'ext.playerSynth' );
        }
    }
}