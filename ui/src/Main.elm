port module Main exposing (Installation, Model, Msg(..), Screen(..), init, main, update)

import Browser
import Browser.Events
import Html exposing (Html, b, button, canvas, div, fieldset, form, h1, h2, h3, header, i, img, input, label, legend, main_, node, p, small, span, strong, text)
import Html.Attributes as A exposing (attribute, class, hidden, id)
import Html.Events exposing (on, onClick, onInput, onSubmit)
import Json.Decode as D
import Paper
import Protocol exposing (Board, Flags, Step)
import Replay
import Updates


type Screen
    = Play
    | Settings
    | Gallery
    | Help
    | Preview


type Installation
    = Manual
    | Offered
    | Installed


type alias Model =
    { flags : Flags
    , board : Board
    , screen : Screen
    , sound : Bool
    , install : Installation
    , updates : Updates.Model
    , difficulty : Int
    , choice : String
    , seed : String
    , error : String
    , copied : Bool
    , request : Int
    }


type Msg
    = Open Screen
    | Close
    | Toggle
    | Pick String
    | Level Int
    | Fresh
    | Edit String
    | Apply
    | Copy
    | Copied ( Int, Bool )
    | BoardUpdate Board
    | Key String
    | Install
    | Print
    | Availability String
    | Upgrade Updates.Msg


port change : (D.Value -> msg) -> Sub msg


port generate : ( Int, String ) -> Cmd msg


port replay : String -> Cmd msg


port walk : String -> Cmd msg


port audio : Bool -> Cmd msg


port copySeed : ( Int, String ) -> Cmd msg


port copyResult : (( Int, Bool ) -> msg) -> Sub msg


port modal : String -> Cmd msg


port printSheet : () -> Cmd msg


port prompt : () -> Cmd msg


port installState : (String -> msg) -> Sub msg


init : Flags -> ( Model, Cmd Msg )
init flags =
    ( { flags = flags
      , board = flags.initial
      , screen = Play
      , sound = flags.sound
      , updates = Updates.init
      , install =
            if flags.installed then
                Installed

            else
                Manual
      , difficulty = flags.initial.level
      , choice = flags.initial.choice
      , seed = flags.initial.code
      , error = ""
      , copied = False
      , request = 0
      }
    , Cmd.none
    )


update : Msg -> Model -> ( Model, Cmd Msg )
update msg m =
    case msg of
        Open Settings ->
            ( { m | screen = Settings, seed = m.board.code, difficulty = m.board.level, choice = m.board.choice, error = "", copied = False, request = m.request + 1 }, modal "settings" )

        Open Gallery ->
            ( { m | screen = Gallery }, modal "types" )

        Open Help ->
            ( { m | screen = Help }, modal "install-help" )

        Open Preview ->
            ( { m | screen = Preview }, modal "preview" )

        Print ->
            ( m, printSheet () )

        Open Play ->
            ( { m | screen = Play }, modal "play" )

        Close ->
            if m.screen == Gallery then
                ( { m | screen = Settings }, modal "type" )

            else
                update (Open Play) m

        Toggle ->
            ( { m | sound = not m.sound }, audio (not m.sound) )

        Pick key ->
            update Close { m | choice = key }

        Level level ->
            ( { m | difficulty = level }, Cmd.none )

        Fresh ->
            if m.screen == Settings then
                ( m, generate ( m.difficulty, m.choice ) )

            else
                ( m, generate ( m.board.level, m.board.choice ) )

        Edit value ->
            ( { m | seed = value, copied = False, error = "", request = m.request + 1 }, Cmd.none )

        Apply ->
            case Replay.parse (String.concat (List.map .key m.flags.styles)) m.seed of
                Just code ->
                    ( m, replay code )

                Nothing ->
                    ( { m | error = "Try a seed like HM4-1P-1234ABCD." }, Cmd.none )

        Copy ->
            ( { m | seed = m.board.code, request = m.request + 1, error = "" }, copySeed ( m.request + 1, m.board.code ) )

        Copied ( number, success ) ->
            if number /= m.request then
                ( m, Cmd.none )

            else
                ( { m
                    | copied = success
                    , error =
                        if success then
                            ""

                        else
                            "Select Copy to share this seed."
                  }
                , Cmd.none
                )

        BoardUpdate board ->
            if m.screen == Settings then
                update (Open Play) { m | board = board }

            else
                ( { m | board = board }, Cmd.none )

        Key key ->
            if (m.screen == Settings || m.screen == Preview) && key == "Escape" then
                update Close m

            else if m.screen == Play && not m.board.won then
                ( m, walk key )

            else
                ( m, Cmd.none )

        Install ->
            ( { m | install = Manual }, prompt () )

        Upgrade action ->
            Updates.update action m.updates
                |> Tuple.mapBoth (\next -> { m | updates = next }) (Cmd.map Upgrade)

        Availability state ->
            if m.install == Installed then
                ( m, Cmd.none )

            else
                ( { m
                    | install =
                        case state of
                            "installed" ->
                                Installed

                            "offered" ->
                                Offered

                            _ ->
                                Manual
                  }
                , Cmd.none
                )


subscriptions : Result String Model -> Sub (Result String Msg)
subscriptions state =
    case state of
        Err _ ->
            Sub.none

        Ok _ ->
            Sub.batch
                [ change (D.decodeValue Protocol.board >> Result.map BoardUpdate >> Result.mapError (always "The maze sent an unreadable move."))
                , copyResult (Copied >> Ok)
                , installState (Availability >> Ok)
                , Sub.map (Upgrade >> Ok) Updates.subscriptions
                , Browser.Events.onKeyDown (D.map (Key >> Ok) (D.field "key" D.string))
                ]


labeled : String -> Html.Attribute msg
labeled =
    attribute "aria-label"


pressed : Bool -> Html.Attribute msg
pressed yes =
    attribute "aria-pressed"
        (if yes then
            "true"

         else
            "false"
        )


icon : String -> Html msg
icon name =
    img [ A.src ("./" ++ name ++ ".svg"), A.alt "" ] []


stepButton : Step -> Html Msg
stepButton step =
    button [ onClick (Key step.key), labeled ("Move " ++ step.key) ]
        [ span [ A.style "transform" ("rotate(" ++ String.fromFloat step.angle ++ "deg)") ] [ text "→" ]
        , if String.startsWith "Arrow" step.key then
            text ""

          else
            small [] [ text step.key ]
        ]


controls : Model -> Html Msg
controls m =
    div [ id "tools", attribute "aria-label" "Controls" ]
        [ div [ id "actions" ]
            [ button [ id "sound", labeled "Sound", A.title "Sound", pressed m.sound, onClick Toggle ]
                [ icon
                    (if m.sound then
                        "sound"

                     else
                        "muted"
                    )
                ]
            , button [ id "flip", labeled "Flip for maze settings", onClick (Open Settings) ]
                [ icon "flip", span [ id "level" ] [ text (List.drop (m.board.level - 1) m.flags.levels |> List.head |> Maybe.withDefault "") ] ]
            , button [ id "new", labeled "New maze", A.title "New maze", onClick Fresh ] [ icon "new" ]
            , button [ id "print", labeled "Print maze", A.title "Print maze", onClick (Open Preview) ] [ icon "print" ]
            , Updates.button (Open Help) m.updates
            ]
        , p [ id "hint", attribute "aria-live" "polite" ]
            [ text
                (if m.board.won then
                    "Star found!"

                 else if m.board.head == 0 then
                    "Drag the fox to the star!"

                 else
                    "Lift and resume at the fox"
                )
            ]
        , div [ id "pad", labeled "Step controls", hidden (List.isEmpty m.board.steps || m.board.won) ] (List.map stepButton m.board.steps)
        ]


heading : String -> String -> String -> Html Msg
heading titleId title closeId =
    header [] [ h2 [ id titleId ] [ text title ], button [ id closeId, labeled ("Close " ++ title), onClick Close ] [ text "✕" ] ]


settings : Model -> List (Html Msg)
settings m =
    [ heading "settings-title" "Maze settings" "back"
    , fieldset []
        [ legend [] [ text "Difficulty" ]
        , div [ id "levels" ] (List.indexedMap (\idx name -> button [ pressed (m.difficulty == idx + 1), onClick (Level (idx + 1)) ] [ text name ]) m.flags.levels)
        ]
    , button [ id "type", attribute "aria-haspopup" "dialog", onClick (Open Gallery) ]
        [ text "Maze type", span [ id "chosen" ] [ text (List.filter (\s -> s.key == m.choice) m.flags.styles |> List.head |> Maybe.map .name |> Maybe.withDefault "Shuffle") ], span [ attribute "aria-hidden" "true" ] [ text "▾" ] ]
    , button [ id "fresh", class "primary", onClick Fresh ] [ text "New maze" ]
    , form [ id "share", onSubmit Apply ]
        [ label [ A.for "seed" ] [ text ("Maze seed · " ++ m.board.name) ]
        , div [ class "row" ]
            [ input [ id "seed", A.autocomplete False, attribute "autocapitalize" "characters", A.spellcheck False, A.value m.seed, onInput Edit ] []
            , button [ A.type_ "button", id "copy", onClick Copy ]
                [ text
                    (if m.copied then
                        "Copied!"

                     else
                        "Copy"
                    )
                ]
            ]
        , p [ id "error", attribute "role" "status" ] [ text m.error ]
        , button [ id "apply", class "primary" ] [ text "Apply seed" ]
        ]
    ]


dialog : String -> String -> List (Html Msg) -> Html Msg
dialog name titleId =
    node "dialog" [ id name, attribute "aria-labelledby" titleId, on "cancel" (D.succeed Close) ]


gallery : Model -> Html Msg
gallery m =
    dialog "types"
        "type-title"
        [ heading "type-title" "Maze type" "close-types"
        , div [ id "gallery" ]
            (List.map
                (\s ->
                    button [ A.value s.key, pressed (m.choice == s.key), onClick (Pick s.key) ]
                        [ if s.key == "X" then
                            span [ attribute "aria-hidden" "true" ] [ text "?" ]

                          else
                            img [ A.src s.image, A.alt "" ] []
                        , text s.name
                        ]
                )
                ({ key = "X", name = "Shuffle", image = "" } :: m.flags.styles)
            )
        ]


help : Model -> Html Msg
help m =
    dialog "install-help"
        "install-title"
        [ heading "install-title"
            (if m.install == Installed then
                "HardMaze updates"

             else
                "Install HardMaze"
            )
            "close-help"
        , Html.map Upgrade (Updates.panel m.flags.build m.updates)
        , p [ id "install-info" ]
            [ text
                (if m.install == Installed then
                    "HardMaze is installed. You can play offline!"

                 else
                    "Keep the fox on your home screen and play offline."
                )
            ]
        , button [ id "install-now", class "primary", hidden (m.install /= Offered), onClick Install ] [ text "Install now" ]
        , div [ hidden (m.install == Installed) ]
            [ h3 [] [ text "iPhone or iPad" ]
            , p [] [ text "In Safari, tap ", b [] [ text "Share" ], text " and choose ", b [] [ text "Add to Home Screen" ], text ". Turn on Open as Web App if shown, then tap Add." ]
            , h3 [] [ text "Android" ]
            , p [] [ text "Open the Chrome menu ⋮. Choose Install or Add to Home screen and follow the prompts." ]
            , h3 [] [ text "Computer" ]
            , p [] [ text "In Chrome or Edge, click the install icon in the address bar or find Install HardMaze in the browser menu." ]
            ]
        ]


layer : String -> Int -> List (Html.Attribute Msg) -> Html Msg
layer name side attrs =
    canvas ([ id name, A.width side, A.height side, attribute "aria-hidden" "true" ] ++ attrs) []


view : Model -> Html Msg
view m =
    let
        flipped : Bool
        flipped =
            m.screen == Gallery || m.screen == Settings

        inactive : Bool -> List (Html.Attribute Msg)
        inactive yes =
            if yes then
                [ attribute "inert" "" ]

            else
                []
    in
    div
        [ class
            (if flipped then
                "flipped"

             else
                ""
            )
        ]
        [ canvas [ id "valley", attribute "aria-hidden" "true" ] []
        , main_ [ class "game", hidden (m.screen == Preview) ]
            [ h1 [] [ canvas [ id "logo", A.width 238, A.height 43, labeled "HardMaze" ] [ text "HardMaze" ] ]
            , div [ id "card" ]
                [ node "section"
                    ([ id "play", labeled "Play" ] ++ inactive flipped)
                    [ layer "map" 640 []
                    , div [ id "board", attribute "role" "application", labeled "Guide the fox to the star. Drag, use arrow keys or choose a numbered exit.", A.tabindex 0 ] []
                    , div [ id "win", hidden (not m.board.won) ]
                        [ div [ id "sparks" ] (List.map (\_ -> i [] [ text "✦" ]) (List.range 1 32))
                        , strong [ attribute "role" "status" ] [ text "You did it!" ]
                        , button [ id "next", onClick Fresh ] [ text "Next maze ➜" ]
                        ]
                    ]
                , node "section" ([ id "settings", labeled "Maze settings" ] ++ inactive (not flipped)) (settings m)
                ]
            , controls m
            , layer "zoom" 220 [ hidden True ]
            ]
        , Paper.view Close Print (List.drop (m.board.level - 1) m.flags.levels |> List.head |> Maybe.withDefault "") m.board
        , gallery m
        , help m
        ]


transition : Result String Msg -> Result String Model -> ( Result String Model, Cmd (Result String Msg) )
transition event state =
    case ( state, event ) of
        ( Ok model, Ok msg ) ->
            Tuple.mapBoth Ok (Cmd.map Ok) (update msg model)

        ( Err reason, _ ) ->
            ( Err reason, Cmd.none )

        ( _, Err reason ) ->
            ( Err reason, Cmd.none )


main : Program D.Value (Result String Model) (Result String Msg)
main =
    Browser.element
        { init =
            \value ->
                case D.decodeValue Protocol.flags value of
                    Ok flags ->
                        Tuple.mapBoth Ok (Cmd.map Ok) (init flags)

                    Err _ ->
                        ( Err "HardMaze could not load the board.", Cmd.none )
        , view =
            \state ->
                case state of
                    Ok m ->
                        Html.map Ok (view m)

                    Err reason ->
                        main_ [ attribute "role" "alert" ] [ p [] [ text reason ], Html.a [ A.href "./" ] [ text "Reload HardMaze" ] ]
        , update = transition
        , subscriptions = subscriptions
        }
