port module Updates exposing (Model, Msg(..), Phase(..), button, init, panel, subscriptions, update)

import Html exposing (Html, div, img, p, small, span, text)
import Html.Attributes as A exposing (class, disabled, id)
import Html.Events exposing (onClick)


type Phase
    = Idle
    | Checking
    | Current
    | Offline
    | Failed
    | Unsupported
    | Ready
    | Reloading
    | ReloadFailed


type alias Model =
    { phase : Phase, request : Int }


init : Model
init =
    { phase = Idle, request = 0 }


type Msg
    = Event String
    | Result ( Int, String )
    | Check
    | Apply


port updateEvent : (String -> msg) -> Sub msg


port updateResult : (( Int, String ) -> msg) -> Sub msg


port checkUpdate : Int -> Cmd msg


port applyUpdate : () -> Cmd msg


subscriptions : Sub Msg
subscriptions =
    Sub.batch [ updateEvent Event, updateResult Result ]


ready : Model -> Bool
ready m =
    List.member m.phase [ Ready, Reloading, ReloadFailed ]


update : Msg -> Model -> ( Model, Cmd Msg )
update msg m =
    let
        stay : ( Model, Cmd Msg )
        stay =
            ( m, Cmd.none )

        show : Phase -> ( Model, Cmd Msg )
        show state =
            ( { m | phase = state }, Cmd.none )
    in
    case msg of
        Check ->
            if ready m || m.phase == Checking then
                stay

            else
                ( { phase = Checking, request = m.request + 1 }, checkUpdate (m.request + 1) )

        Apply ->
            if m.phase == Ready || m.phase == ReloadFailed then
                ( { m | phase = Reloading }, applyUpdate () )

            else
                stay

        Event event ->
            if event == "reload-failed" then
                show ReloadFailed

            else if ready m then
                stay

            else
                case event of
                    "check" ->
                        update Check m

                    "ready" ->
                        show Ready

                    "offline" ->
                        show Offline

                    _ ->
                        show Failed

        Result ( request, value ) ->
            if m.phase /= Checking || request /= m.request then
                stay

            else
                case value of
                    "ready" ->
                        show Ready

                    "current" ->
                        show Current

                    "offline" ->
                        show Offline

                    "unsupported" ->
                        show Unsupported

                    _ ->
                        show Failed


button : msg -> Model -> Html msg
button open m =
    let
        label : String
        label =
            if ready m then
                "Update HardMaze"

            else
                "Install HardMaze or check for updates"
    in
    Html.button
        [ id "install", A.attribute "aria-label" label, A.title label, A.attribute "aria-haspopup" "dialog", A.classList [ ( "update-ready", ready m ) ], onClick open ]
        [ img [ A.alt "", A.src "./install.svg" ] []
        , if ready m then
            span [ class "badge" ] [ text "Update" ]

          else
            text ""
        ]


description : Phase -> ( String, String )
description phase =
    case phase of
        Idle ->
            ( "idle", "" )

        Checking ->
            ( "checking", "Checking for updates…" )

        Current ->
            ( "current", "HardMaze is up to date." )

        Offline ->
            ( "offline", "Offline. We’ll check when you reconnect." )

        Failed ->
            ( "error", "Couldn’t check or download the update. Try again." )

        Unsupported ->
            ( "unsupported", "This browser can’t install updates. Reload while online." )

        Ready ->
            ( "ready", "Update ready. Your maze and trail will stay with you." )

        Reloading ->
            ( "reloading", "Opening the new version…" )

        ReloadFailed ->
            ( "reload-failed", "Couldn’t restart. Your game is still here." )


panel : String -> Model -> Html Msg
panel build m =
    let
        ( state, details ) =
            description m.phase
    in
    div [ id "updates", A.attribute "data-state" state ]
        [ small [] [ text ("Build " ++ build) ]
        , p [ A.attribute "role" "status" ] [ text details ]
        , if ready m then
            Html.button [ id "apply-update", class "primary", onClick Apply, disabled (m.phase == Reloading) ] [ text "Update now" ]

          else if m.phase == Unsupported then
            text ""

          else
            Html.button [ id "check-update", onClick Check, disabled (m.phase == Checking) ] [ text "Check for updates" ]
        ]
