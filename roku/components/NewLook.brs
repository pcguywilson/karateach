' ---------- the new look for every game (the default; the phone can switch back to the old art) ----------
' Soccer has its own pilot (SetupSoccerPilot in MainScene.brs). For the other games
' the normal game is built first, then its pictures are swapped for the new ones:
' a layered background, and characters with several poses that swap mid-move. The
' normal animations still move everything; NLHit and NLOops add the pose swaps on top.
' The pictures come from roku-tools/prep-game-art.mjs (roku/images/nl).

function NLGames() as object
    return ["boss", "ninja", "basketball", "kart", "baseball", "dodgeball", "sumo", "boards", "revenge"]
end function

function NLHas(g as string) as boolean
    for each n in NLGames()
        if n = g then return true
    end for
    return false
end function

function NLSize(file as string) as object
    if m.nlSizes = invalid then m.nlSizes = ParseJson(ReadAsciiFile("pkg:/images/nl/sizes.json"))
    if m.nlSizes = invalid then return [100, 100]
    s = m.nlSizes[file]
    if s = invalid then return [100, 100]
    return s
end function

function NLUri(file as string) as string
    ext = ".png"
    if file.InStr("_back") > 0 or file.InStr("_floor") > 0 or file.InStr("_road") > 0 or file.InStr("_field") > 0 then ext = ".jpg"
    return "pkg:/images/nl/" + file + ext
end function

' Gives a poster a set of pose pictures as children, standing at the bottom centre of
' its box (or centred, for things that spin). Its own picture is hidden. The first
' pose shows; the others wait.
sub Dress(id as string, files as object, anchor as string)
    n = m.top.findNode(id)
    if n = invalid then return
    if m.nlLift = invalid then m.nlLift = 0
    n.uri = ""
    n.removeChildrenIndex(n.getChildCount(), 0)
    if m.nlPoses = invalid then m.nlPoses = {}
    m.nlPoses[id] = files
    for i = 0 to files.Count() - 1
        sz = NLSize(files[i])
        p = CreateObject("roSGNode", "Poster")
        p.id = id + ":" + files[i]
        p.uri = NLUri(files[i])
        p.width = sz[0]
        p.height = sz[1]
        if anchor = "center"
            p.translation = [(n.width - sz[0]) / 2, (n.height - sz[1]) / 2]
        else
            p.translation = [(n.width - sz[0]) / 2, n.height - sz[1] - m.nlLift]
        end if
        if i > 0 then p.opacity = 0
        n.appendChild(p)
    end for
end sub

' Back to the first pose.
sub PoseReset(id as string)
    if m.nlPoses = invalid or m.nlPoses[id] = invalid then return
    files = m.nlPoses[id]
    for i = 0 to files.Count() - 1
        c = m.top.findNode(id + ":" + files[i])
        if c <> invalid
            if i = 0 then c.opacity = 1 else c.opacity = 0
        end if
    end for
end sub

' Swaps poses over time: seq is a list of [time, file]; the first pose shows until
' the first swap.
sub Poses(a as object, id as string, seq as object)
    if m.nlPoses = invalid or m.nlPoses[id] = invalid then return
    files = m.nlPoses[id]
    for each f in files
        cur = files[0]
        times = [0.0]
        vals = [0.0]
        if f = cur then vals[0] = 1.0
        for each st in seq
            was = 0.0
            if f = cur then was = 1.0
            cur = st[1]
            now = 0.0
            if f = cur then now = 1.0
            times.push(st[0])
            vals.push(was)
            times.push(st[0] + 0.01)
            vals.push(now)
        end for
        K(a, id + ":" + f, "opacity", times, vals)
    end for
end sub

' Puts a full-width floor under everything, from y down to the bottom.
sub NLFloor(file as string, y as integer)
    f = CreateObject("roSGNode", "Poster")
    f.id = "nlFloor"
    f.uri = NLUri(file)
    f.translation = [0, y]
    f.width = 1920
    f.height = 1080 - y
    f.loadDisplayMode = "scaleToFill"
    m.props.insertChild(f, 0)
end sub

function NLPoster(id as string, file as string, x as float, y as float) as object
    sz = NLSize(file)
    p = NewPoster(m.props, id, NLUri(file), x, y, sz[0], sz[1])
    p.scaleRotateCenter = [sz[0] / 2, sz[1] / 2]
    return p
end function

sub HideUri(name as string)
    for each c in m.props.getChildren(-1, 0)
        if c.uri = "pkg:/images/" + name then c.opacity = 0
    end for
end sub

' Runs after the normal game is built.
sub NLSetup(g as string)
    kid = ["all_kid_ready"]
    if g = "boss"
        m.bg.uri = NLUri("boss_boss_arena_back")
        NLFloor("boss_boss_arena_floor", 700)
        ' A smaller row of cheering minions along the back of the floor.
        cr = NLPoster("nlCrowd", "boss_minion_crowd", 0, 520)
        cr.height = 200
        m.props.removeChild(cr)
        m.props.insertChild(cr, 1)
        Dress("sen", ["boss_grumbles_ready"], "feet")
        Dress("senOuch", ["boss_grumbles_ouch"], "feet")
        Dress("senFall", ["boss_grumbles_dizzy"], "feet")
        n = NewPoster(m.props, "senLaugh", "", 1280, 440, 420, 520)
        Dress("senLaugh", ["boss_grumbles_laugh"], "feet")
        m.top.findNode("hat").uri = ""
        kid = ["all_kid_ready", "boss_kid_boss_punch", "boss_kid_boss_kick", "boss_kid_boss_wobble", "all_kid_cheer"]
    else if g = "ninja"
        m.bg.uri = NLUri("ninja_ninja_garden_back")
        NLFloor("ninja_ninja_garden_floor", 690)
        NLPoster("nlPeek", "ninja_minion_ninja_peek", 1920, 420)
        Dress("target", ["ninja_ninja_target"], "feet")
        Dress("star", ["ninja_ninja_star"], "center")
        kid = ["ninja_kid_ninja_ready", "ninja_kid_ninja_throw", "all_kid_cheer"]
    else if g = "basketball"
        m.bg.uri = NLUri("basketball_gym_back")
        NLFloor("basketball_gym_floor", 690)
        ' The new hoop: its rim sits where the ball drops through (centre 1550, 515).
        hoop = m.top.findNode("hoop")
        sz = NLSize("basketball_hoop")
        hoop.uri = NLUri("basketball_hoop")
        hoop.width = sz[0]
        hoop.height = sz[1]
        hoop.translation = [1550 - sz[0] * 0.45, 515 - sz[1] * 0.23]
        ' The net flicks up as the ball drops through (right edges lined up).
        sw = NLSize("basketball_hoop_swish")
        NLPoster("nlSwish", "basketball_hoop_swish", hoop.translation[0] + sz[0] - sw[0], hoop.translation[1] + sz[1] - sw[1])
        NLPoster("nlBlock", "basketball_minion_hoops_block", 1390, 1100)
        kid = ["basketball_kid_hoops_ready", "basketball_kid_hoops_shoot", "all_kid_cheer"]
    else if g = "kart"
        m.bg.uri = NLUri("kart_track_back")
        NLFloor("kart_track_road", 640)
        Dress("kart", ["kart_kart_kid", "kart_kart_kid_boost"], "feet")
        Dress("rival", ["kart_kart_minion", "kart_kart_minion_spin"], "feet")
    else if g = "baseball"
        m.bg.uri = NLUri("baseball_ballpark_back")
        NLFloor("baseball_ballpark_field", 640)
        Dress("pitcher", ["baseball_minion_pitch_ready", "baseball_minion_pitch_throw", "baseball_minion_pitch_shock"], "feet")
        m.top.findNode("bat").uri = ""
        kid = ["baseball_kid_bat_ready", "baseball_kid_bat_swing", "all_kid_cheer"]
    else if g = "dodgeball"
        m.bg.uri = NLUri("dodgeball_court_back")
        NLFloor("dodgeball_court_floor", 600)
        Dress("foe", ["dodgeball_minion_dodge_ready", "dodgeball_minion_dodge_bonk", "dodgeball_minion_dodge_catch"], "feet")
        kid = ["all_kid_ready", "all_kid_cheer"]
    else if g = "sumo"
        m.bg.uri = NLUri("sumo_sumo_hall_back")
        sz = NLSize("sumo_sumo_ring")
        ring = CreateObject("roSGNode", "Poster")
        ring.id = "nlFloor"
        ring.uri = NLUri("sumo_sumo_ring")
        ring.width = sz[0]
        ring.height = sz[1]
        ring.translation = [(1920 - sz[0]) / 2, 450]
        m.props.insertChild(ring, 0)
        Dress("foe", ["sumo_minion_sumo_ready", "sumo_minion_sumo_wobble", "sumo_minion_sumo_out"], "feet")
        kid = ["all_kid_ready", "sumo_kid_sumo_push", "sumo_kid_sumo_stomp", "all_kid_cheer"]
    else if g = "boards" or g = "revenge"
        m.bg.uri = NLUri("boards_dojo_back")
        NLFloor("boards_dojo_floor", 640)
        HideUri("holder.png")
        for side = 0 to 3
            s = side.ToStr()
            Dress("board" + s, ["boards_board_whole"], "feet")
            m.top.findNode("boardA" + s).uri = ""
            m.top.findNode("boardB" + s).uri = ""
            b = m.top.findNode("board" + s)
            sz = NLSize("boards_board_broken")
            p = NLPoster("nlBroken" + s, "boards_board_broken", b.translation[0] + (b.width - sz[0]) / 2, b.translation[1] + b.height - sz[1])
        end for
        kid = ["all_kid_ready", "boards_kid_chop", "boards_kid_board_kick", "boards_kid_ouch_hand", "all_kid_cheer"]
    end if
    ' In Boards the kid stands between the boards, above the answer row.
    m.nlLift = 0
    if g = "boards" or g = "revenge" then m.nlLift = 190
    if g <> "kart" then Dress("kid", kid, "feet")
    m.nlLift = 0
end sub

' Before each question, after the normal props are put back.
sub NLReset(g as string)
    if m.nlPoses <> invalid
        for each id in m.nlPoses
            PoseReset(id)
        end for
    end if
    m.kid.scale = [1, 1]
    if g = "baseball"
        ' The batter at home plate on the left, the pitcher far out on the right.
        m.kid.translation = [190, 560]
        SetT("pitcher", 1560, 560, 0)
        SetT("bb", 1540, 640, 0)
    else if g = "boss"
        SetOp("senLaugh", 0)
        SetOp("hat", 0)
    else if g = "ninja"
        ' The star is in his hand until he throws it.
        SetOp("star", 0)
        SetT("nlPeek", 1920, 420, 0)
    else if g = "basketball"
        SetOp("bball", 0)
        SetOp("nlSwish", 0)
        SetT("nlBlock", 1390, 1100, 0)
    else if g = "boards" or g = "revenge"
        for side = 0 to 3
            SetOp("nlBroken" + side.ToStr(), 0)
            n = m.top.findNode("nlBroken" + side.ToStr())
            if n <> invalid then n.scale = [1, 1]
        end for
    end if
end sub

' Pose swaps that go with a right answer; runs beside the normal animation.
sub NLHit(g as string, kind as string, ok as integer)
    a = Anim(3.0)
    if kind = "bosshit"
        hitPose = "boss_kid_boss_punch"
        if Rnd(2) = 2 then hitPose = "boss_kid_boss_kick"
        Poses(a, "kid", [[0.05, hitPose], [0.6, "all_kid_ready"]])
    else if kind = "bossfall"
        Poses(a, "kid", [[0.05, "boss_kid_boss_kick"], [0.8, "all_kid_ready"], [1.3, "all_kid_cheer"]])
    else if g = "ninja"
        Poses(a, "kid", [[0.12, "ninja_kid_ninja_throw"], [0.7, "all_kid_cheer"]])
        K(a, "star", "opacity", [0.14, 0.15], [0.0, 1.0])
    else if g = "basketball"
        Poses(a, "kid", [[0.18, "basketball_kid_hoops_shoot"], [1.0, "all_kid_cheer"]])
        K(a, "bball", "opacity", [0.19, 0.2], [0.0, 1.0])
        K(a, "hoop", "opacity", [0.9, 0.91, 1.5, 1.51], [1.0, 0.0, 0.0, 1.0])
        K(a, "nlSwish", "opacity", [0.9, 0.91, 1.5, 1.51], [0.0, 1.0, 1.0, 0.0])
    else if g = "kart"
        Poses(a, "kart", [[0.25, "kart_kart_kid_boost"], [1.6, "kart_kart_kid"]])
        Poses(a, "rival", [[0.6, "kart_kart_minion_spin"], [1.25, "kart_kart_minion"]])
    else if g = "baseball"
        Poses(a, "pitcher", [[0.0, "baseball_minion_pitch_throw"], [0.6, "baseball_minion_pitch_shock"]])
        Poses(a, "kid", [[0.42, "baseball_kid_bat_swing"], [1.1, "all_kid_cheer"]])
    else if g = "dodgeball"
        ' He jumps the ball, then it bounces back and bonks the penguin.
        Poses(a, "kid", [[0.2, "all_kid_cheer"], [0.75, "all_kid_ready"], [1.35, "all_kid_cheer"]])
        Poses(a, "foe", [[1.3, "dodgeball_minion_dodge_bonk"]])
    else if g = "sumo"
        Poses(a, "kid", [[0.2, "sumo_kid_sumo_push"], [0.85, "sumo_kid_sumo_stomp"], [1.5, "all_kid_cheer"]])
        if m.pushes >= 7
            Poses(a, "foe", [[0.25, "sumo_minion_sumo_wobble"], [0.7, "sumo_minion_sumo_out"]])
        else
            Poses(a, "foe", [[0.25, "sumo_minion_sumo_wobble"], [1.2, "sumo_minion_sumo_ready"]])
        end if
    else if g = "boards" or g = "revenge"
        side = ok
        if side < 0 then side = 0
        side = side mod 4
        s = side.ToStr()
        hitPose = "boards_kid_chop"
        if Rnd(2) = 2 then hitPose = "boards_kid_board_kick"
        Poses(a, "kid", [[0.25, hitPose], [0.75, "all_kid_cheer"]])
        ' He faces the board he breaks: the two left boards mean facing left.
        if side < 2 then K(a, "kid", "scale", [0.0, 0.01, 1.2, 1.21], [[-1.0, 1.0], [-1.0, 1.0], [-1.0, 1.0], [1.0, 1.0]])
        K(a, "nlBroken" + s, "opacity", [0.44, 0.45, 1.5, 1.8], [0.0, 1.0, 1.0, 0.0])
        K(a, "nlBroken" + s, "scale", [0.45, 0.55, 0.7], [[0.8, 0.8], [1.15, 1.15], [1.0, 1.0]])
    end if
    PlayAnim(a)
end sub

' Pose swaps that go with a wrong answer; runs beside the oops gag.
sub NLOops(g as string)
    a = Anim(1.8)
    if g = "boss"
        Poses(a, "kid", [[0.05, "boss_kid_boss_wobble"], [1.3, "all_kid_ready"]])
        K(a, "sen", "opacity", [0.05, 0.06, 1.4, 1.41], [1.0, 0.0, 0.0, 1.0])
        K(a, "senLaugh", "opacity", [0.05, 0.06, 1.4, 1.41], [0.0, 1.0, 1.0, 0.0])
    else if g = "ninja"
        ' A ninja penguin peeks out, giggles and hides again.
        K(a, "nlPeek", "translation", [0.1, 0.4, 1.3, 1.6], [[1920.0, 420.0], [1730.0, 420.0], [1730.0, 420.0], [1920.0, 420.0]])
    else if g = "basketball"
        ' A penguin jumps up in front of the hoop.
        K(a, "nlBlock", "translation", [0.05, 0.35, 1.2, 1.6], [[1390.0, 1100.0], [1390.0, 560.0], [1390.0, 600.0], [1390.0, 1100.0]])
    else if g = "dodgeball"
        Poses(a, "foe", [[0.05, "dodgeball_minion_dodge_catch"]])
        K(a, "dball", "opacity", [0.05, 0.06], [1.0, 0.0])
    else if g = "boards" or g = "revenge"
        Poses(a, "kid", [[0.05, "boards_kid_ouch_hand"], [1.5, "all_kid_ready"]])
    else if g = "baseball"
        Poses(a, "pitcher", [[0.0, "baseball_minion_pitch_throw"], [0.5, "baseball_minion_pitch_ready"]])
        Poses(a, "kid", [[0.4, "baseball_kid_bat_swing"], [1.0, "baseball_kid_bat_ready"]])
    end if
    PlayAnim(a)
end sub
