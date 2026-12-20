module Paper exposing (view)

import Html exposing (Html, button, div, h2, header, img, p, span, strong, text)
import Html.Attributes exposing (alt, class, id, src)
import Html.Events exposing (onClick)
import Protocol exposing (Board)


view : msg -> msg -> String -> Board -> Html msg
view leave print level board =
    div [ id "paper" ]
        [ div [ class "sheet" ]
            [ header []
                [ strong [] [ text "HardMaze" ]
                , span [] [ text level ]
                ]
            , h2 [] [ text board.name ]
            , p [] [ text "Guide the fox to the star without crossing a solid line." ]
            , img [ id "paper-maze", src board.diagram, alt ("Unsolved " ++ board.name ++ " maze") ] []
            , div [ class "sheet-footer" ]
                [ span [] [ text "Play this maze again · Seed" ]
                , strong [ id "paper-seed" ] [ text board.code ]
                ]
            ]
        , div [ class "row" ]
            [ button [ id "leave-print", onClick leave ] [ text "Back to game" ]
            , button [ id "send-print", class "primary", onClick print ]
                [ img [ src "./print.svg", alt "" ] [], text "Print" ]
            ]
        ]
