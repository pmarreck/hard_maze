module Replay exposing (parse)


parse : String -> String -> Maybe String
parse kinds raw =
    let
        code : String
        code =
            String.toUpper (String.trim raw)

        allowed : Bool
        allowed =
            case String.split "-" code of
                [ version, mode, seed ] ->
                    String.length seed
                        == 8
                        && String.all Char.isHexDigit seed
                        && String.contains (String.left 1 mode) "1234"
                        && (case version of
                                "HM1" ->
                                    String.length mode == 1

                                "HM2" ->
                                    String.length mode == 2 && String.contains (String.right 1 mode) ("X" ++ String.left 7 kinds)

                                "HM3" ->
                                    String.length mode == 2 && String.contains (String.right 1 mode) ("X" ++ String.left 9 kinds)

                                "HM4" ->
                                    String.length mode == 2 && String.contains (String.right 1 mode) ("X" ++ kinds)

                                _ ->
                                    False
                           )

                _ ->
                    False
    in
    if allowed then
        Just code

    else
        Nothing
