module ReplayTest exposing (tests)

import Expect
import Replay
import Test exposing (Test, describe, test)


tests : Test
tests =
    describe "Replay codes"
        [ test "HM1 through HM3 remain playable" <|
            \_ ->
                [ "HM1-1-00000000", "HM2-2R-11111111", " hm3-4a-deadbeef ", "HM3-1H-ABCDEFGH", "HM2-1H-00000000", "HM3-9A-FF" ]
                    |> List.map (Replay.parse "BKDGSTRHA")
                    |> Expect.equal [ Just "HM1-1-00000000", Just "HM2-2R-11111111", Just "HM3-4A-DEADBEEF", Nothing, Nothing, Nothing ]
        ]
