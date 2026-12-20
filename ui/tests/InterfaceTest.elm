module InterfaceTest exposing (tests)

import Expect
import Json.Decode as Decode
import Main exposing (Msg(..), Screen(..))
import Protocol
import Test exposing (Test, describe, test)


tests : Test
tests =
    let
        board : Protocol.Board
        board =
            { code = "HM3-2A-00000042", level = 2, choice = "A", name = "Aperiodic Hat", won = False, head = 0, steps = [], diagram = "print" }

        run : List Msg -> Main.Model
        run =
            List.foldl (\msg m -> Tuple.first (Main.update msg m))
                (Tuple.first (Main.init { styles = [], levels = [], installed = False, sound = True, build = "local", initial = board }))
    in
    describe "Interface"
        [ test "selection stays pending until the new board arrives" <|
            \_ ->
                let
                    chosen : Main.Model
                    chosen =
                        run [ Open Settings, Open Gallery, Pick "H", Fresh ]
                in
                ( chosen.screen, chosen.choice, chosen.board.choice )
                    |> Expect.equal ( Settings, "H", "A" )
        , test "copy replies from before an edit are ignored" <|
            \_ ->
                (run [ Open Settings, Copy, Edit "new", Copied ( 2, True ) ]).copied |> Expect.equal False
        , test "preview and print keep the active maze and return to play" <|
            \_ ->
                let
                    after : Main.Model
                    after =
                        run [ Open Preview, Print, Key "Escape" ]
                in
                ( after.screen, after.board ) |> Expect.equal ( Play, board )
        , test "missing, null and mistyped moves fail decoding" <|
            \_ ->
                [ "{}", "null", """{"code":"HM3-2A-00000042","level":2,"choice":"A","name":"Hat","head":0,"won":false,"diagram":"print","steps":[{"key":"1","angle":"0"}]}""" ]
                    |> List.map (Decode.decodeString Protocol.board >> Result.toMaybe)
                    |> Expect.equal [ Nothing, Nothing, Nothing ]
        ]
