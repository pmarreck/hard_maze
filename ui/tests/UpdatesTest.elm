module UpdatesTest exposing (tests)

import Expect
import Test exposing (Test, describe, test)
import Updates exposing (Msg(..), Phase(..))


run : List Msg -> Updates.Model
run =
    List.foldl (\msg model -> Tuple.first (Updates.update msg model)) Updates.init


tests : Test
tests =
    describe "App updates"
        [ test "overlapping automatic checks coalesce" <|
            \_ ->
                run [ Event "check", Event "check", Check ] |> Expect.equal { phase = Checking, request = 1 }
        , test "a disconnected check cannot clear a newer result" <|
            \_ ->
                run [ Check, Event "offline", Event "check", Result ( 1, "current" ) ]
                    |> Expect.equal { phase = Checking, request = 2 }
        , test "only a ready version can reload the page" <|
            \_ ->
                (run [ Check, Result ( 1, "error" ), Apply ]).phase |> Expect.equal Failed
        , test "a verified release stays available offline despite stale results" <|
            \_ ->
                (run [ Check, Event "ready", Result ( 1, "current" ), Event "offline", Apply ]).phase
                    |> Expect.equal Reloading
        , test "unexpected status cannot report success" <|
            \_ ->
                (run [ Check, Result ( 1, "unknown" ) ]).phase |> Expect.equal Failed
        ]
