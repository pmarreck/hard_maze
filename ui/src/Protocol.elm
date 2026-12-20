module Protocol exposing (Board, Flags, Step, Style, board, flags)

import Json.Decode as D exposing (Decoder)


type alias Style =
    { key : String, name : String, image : String }


type alias Step =
    { key : String, angle : Float }


type alias Board =
    { code : String, level : Int, choice : String, name : String, head : Int, won : Bool, steps : List Step, diagram : String }


type alias Flags =
    { styles : List Style, levels : List String, initial : Board, installed : Bool, sound : Bool, build : String }


board : Decoder Board
board =
    D.map8 Board
        (D.field "code" D.string)
        (D.field "level" D.int)
        (D.field "choice" D.string)
        (D.field "name" D.string)
        (D.field "head" D.int)
        (D.field "won" D.bool)
        (D.field "steps" (D.list (D.map2 Step (D.field "key" D.string) (D.field "angle" D.float))))
        (D.field "diagram" D.string)


flags : Decoder Flags
flags =
    D.map6 Flags
        (D.field "styles" (D.list (D.map3 Style (D.field "key" D.string) (D.field "name" D.string) (D.field "image" D.string))))
        (D.field "levels" (D.list D.string))
        (D.field "initial" board)
        (D.field "installed" D.bool)
        (D.field "sound" D.bool)
        (D.field "build" D.string)
