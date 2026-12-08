' Karateach TV. Draws whatever snapshot the phone last sent through the relay.
' The phone owns the game; this file only lays out screens and plays animations.

sub init()
    m.ink = "0x14213DFF"
    m.white = "0xFFFFFFFF"
    m.sun = "0xFFD23FFF"
    m.anims = []
    m.lastRev = -1
    m.lastEv = -1
    m.curQ = -1
    m.curGame = ""
    m.curScreen = ""
    m.qStart = invalid
    m.pushes = 0
    m.qDur = 0
    m.tileLay = ""

    m.fonts = {}
    m.bg = m.top.findNode("bg")
    m.pairLayer = m.top.findNode("pairLayer")
    m.menuLayer = m.top.findNode("menuLayer")
    m.playLayer = m.top.findNode("playLayer")
    m.revealLayer = m.top.findNode("revealLayer")
    m.voice = m.top.findNode("voice")
    m.voice.observeField("state", "onVoiceState")
    m.lastSay = -1
    m.lastStory = -1
    m.lastClip = -1
    m.clipOn = false
    m.voiceOn = false
    m.micOn = false
    m.introLayer = m.top.findNode("introLayer")
    m.sumLayer = m.top.findNode("sumLayer")
    m.overlay = m.top.findNode("overlay")
    m.props = m.top.findNode("props")
    m.kid = m.top.findNode("kid")
    m.kid.scaleRotateCenter = [150, 210]
    m.tilesGroup = m.top.findNode("tiles")
    m.status = m.top.findNode("status")

    StyleLabel("pairTitle", 120, m.sun, true)
    StyleLabel("pairCode", 170, m.ink, true)
    StyleLabel("pairHelp", 38, m.ink, false)
    StyleLabel("introTitle", 72, m.ink, true)
    StyleLabel("introText", 48, m.ink, false)
    StyleLabel("introGo", 68, m.sun, true)
    StyleLabel("pairWait", 44, m.white, false)
    StyleLabel("menuTitle", 84, m.white, true)
    StyleLabel("menuTitleShadow", 84, m.ink, true)
    StyleLabel("menuSub", 40, "0xCFE0FFFF", false)
    StyleLabel("prompt", 80, m.ink, true)
    StyleLabel("sub", 38, "0x4A5563FF", false)
    StyleLabel("sayHint", 60, m.white, true)
    StyleLabel("heard", 46, m.sun, false)
    StyleLabel("hudName", 36, m.white, true)
    StyleLabel("hudTitle", 36, m.sun, true)
    StyleLabel("hudCoins", 36, m.white, true)
    StyleLabel("hudCount", 36, m.white, true)
    StyleLabel("streak", 40, m.sun, true)
    StyleLabel("hpLabel", 36, m.white, true)
    StyleLabel("rvLang", 50, m.sun, true)
    StyleLabel("rvWord", 120, m.ink, true)
    StyleLabel("rvEn", 64, "0x1E5BD8FF", true)
    StyleLabel("rvSay", 76, m.sun, true)
    StyleLabel("sumTitle", 96, m.white, true)
    StyleLabel("sumTitleShadow", 96, m.ink, true)
    StyleLabel("sumSub", 56, m.white, true)
    StyleLabel("sumProg", 42, "0xCFE0FFFF", false)
    StyleLabel("status", 20, "0xFFFFFF66", false)

    BuildTiles()
    BuildOverlay()

    m.roomCode = RoomCode()
    m.top.findNode("pairCode").text = m.roomCode
    m.top.findNode("pairHelp").text = "On the phone, open" + Chr(10) + "pcguywilson.github.io/karateach" + Chr(10) + "and type this code"
    m.top.findNode("pairWait").text = "Waiting for the phone..."
    ShowOnly("pair")
    m.top.setFocus(true)

    m.tick = CreateObject("roSGNode", "Timer")
    m.tick.duration = 0.1
    m.tick.repeat = true
    m.tick.observeField("fire", "onTick")
    m.top.appendChild(m.tick)
    m.clock = CreateObject("roTimespan")

    InitSounds()

    task = CreateObject("roSGNode", "RelayTask")
    task.observeField("snapshotJson", "onSnapshot")
    task.observeField("statusText", "onStatus")
    task.relayUrl = RelayUrl()
    task.roomCode = m.roomCode
    task.control = "RUN"
    m.task = task
end sub

' ---------- helpers ----------

function GetFont(size as integer, bold as boolean) as object
    key = size.ToStr() + "b" + bold.ToStr()
    if m.fonts[key] <> invalid then return m.fonts[key]
    f = CreateObject("roSGNode", "Font")
    if bold
        f.uri = "font:BoldSystemFontFile"
    else
        f.uri = "font:SystemFontFile"
    end if
    f.size = size
    m.fonts[key] = f
    return f
end function

sub StyleLabel(id as string, size as integer, color as string, bold as boolean)
    node = m.top.findNode(id)
    if node = invalid then return
    node.font = GetFont(size, bold)
    node.color = color
end sub

function NewLabel(parent as object, id as string, x as integer, y as integer, w as integer, h as integer, size as integer, color as string, bold as boolean) as object
    l = CreateObject("roSGNode", "Label")
    if id <> "" then l.id = id
    l.translation = [x, y]
    l.width = w
    l.height = h
    l.font = GetFont(size, bold)
    l.color = color
    l.horizAlign = "center"
    l.vertAlign = "center"
    parent.appendChild(l)
    return l
end function

function NewPoster(parent as object, id as string, uri as string, x as integer, y as integer, w as integer, h as integer) as object
    p = CreateObject("roSGNode", "Poster")
    if id <> "" then p.id = id
    p.uri = uri
    p.translation = [x, y]
    p.width = w
    p.height = h
    p.loadDisplayMode = "scaleToFill"
    p.scaleRotateCenter = [w / 2, h / 2]
    parent.appendChild(p)
    return p
end function

function Txt(v as dynamic) as string
    if v = invalid then return ""
    t = type(v)
    if t = "String" or t = "roString" then return v
    if t = "Integer" or t = "roInteger" or t = "LongInteger" or t = "roLongInteger" then return v.ToStr()
    if t = "Float" or t = "roFloat" or t = "Double" or t = "roDouble" then return Int(v).ToStr()
    if t = "Boolean" or t = "roBoolean" then return v.ToStr()
    return ""
end function

function IsTrue(v as dynamic) as boolean
    if v = invalid then return false
    t = type(v)
    if t = "Boolean" or t = "roBoolean" then return v
    return false
end function

function Num(v as dynamic, fallback as dynamic) as dynamic
    if v = invalid then return fallback
    t = type(v)
    if t = "String" or t = "roString" then return fallback
    return v
end function

function RoomCode() as string
    sec = CreateObject("roRegistrySection", "karateach")
    if sec.Exists("code")
        code = sec.Read("code")
        if Len(code) = 4 then return code
    end if
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    code = ""
    for i = 1 to 4
        code = code + chars.Mid(Rnd(chars.Len()) - 1, 1)
    end for
    sec.Write("code", code)
    sec.Flush()
    return code
end function

sub ShowOnly(name as string)
    m.pairLayer.visible = (name = "pair")
    m.menuLayer.visible = (name = "menu")
    m.playLayer.visible = (name = "play" or name = "reveal" or name = "intro")
    m.introLayer.visible = (name = "intro")
    m.top.findNode("card").visible = (name <> "intro")
    m.revealLayer.visible = (name = "reveal")
    m.sumLayer.visible = (name = "sum")
    m.top.findNode("storyLayer").visible = (name = "story")
    m.top.findNode("videoLayer").visible = (name = "video")
end sub

' ---------- relay ----------

sub onStatus()
    m.status.text = m.task.statusText
end sub

function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false
    if key = "options"
        m.status.visible = not m.status.visible
        return true
    end if
    return false
end function

sub onSnapshot()
    raw = m.task.snapshotJson
    if raw = invalid or raw = "" then return
    snap = ParseJson(raw)
    if snap = invalid then return
    rev = Num(snap.rev, 0)
    if rev <= m.lastRev then return
    m.lastRev = rev
    ' rev is the phone's clock in ms. Skip a leftover snapshot from an old session.
    if rev > 1000000000000
        now = CreateObject("roDateTime").AsSeconds()
        if now - Int(rev / 1000) > 1800 then return
    end if
    x = snap.x
    if x = invalid then return
    Render(x)
end sub

sub Render(x as object)
    s = Txt(x.s)
    g = Txt(x.g)
    if s <> "q" and s <> "reveal"
        StopTimer()
    end if
    if s <> m.curScreen and s <> "q" and s <> "reveal"
        ClearOverlay()
    end if
    m.curScreen = s
    if s <> "video" then StopClip()
    RenderHud(x)
    PlayVoice(x.say)

    if s = "menu"
        RenderMenu(x)
    else if s = "q"
        RenderQuestion(x)
    else if s = "reveal"
        RenderReveal(x)
    else if s = "cele"
        ShowOnly("play")
        ev = x.ev
        if ev <> invalid and Num(ev.id, -1) <> m.lastEv
            m.lastEv = Num(ev.id, -1)
            PlayCelebration(Num(ev.sc, 0), Txt(x.t))
        end if
    else if s = "sum"
        RenderSummary(x)
    else if s = "intro"
        RenderIntro(x)
    else if s = "story"
        RenderStory(x)
    else if s = "video"
        RenderVideo(x)
    end if
end sub

' How to play, over the game's own scene.
sub RenderIntro(x as object)
    ShowOnly("intro")
    StopAnims()
    ClearOverlay()
    SetupGame(Txt(x.g))
    ResetProps()
    m.curQ = -1
    for each t in m.tiles
        t.group.visible = false
    end for
    m.top.findNode("card").visible = false
    m.top.findNode("prompt").text = ""
    m.top.findNode("sub").text = ""
    m.top.findNode("sayBox").visible = false
    m.top.findNode("hudTitle").text = Txt(x.t)
    m.top.findNode("introTitle").text = Txt(x.t)
    m.top.findNode("introText").text = Txt(x.how)
end sub

' ---------- menu ----------

sub RenderMenu(x as object)
    ShowOnly("menu")
    m.bg.uri = "pkg:/images/bg_menu.png"
    m.curGame = ""
    m.curQ = -1
    title = Txt(x.t)
    m.top.findNode("menuTitle").text = title
    m.top.findNode("menuTitleShadow").text = title
    m.top.findNode("menuSub").text = Txt(x.st)
    holder = m.top.findNode("menuItems")
    holder.removeChildrenIndex(holder.getChildCount(), 0)
    items = x.items
    if items = invalid then return
    count = items.Count()
    perCol = 4
    if count > 8 then perCol = 5
    i = 0
    for each it in items
        if i >= 10 then exit for
        col = Int(i / perCol)
        row = i mod perCol
        rx = col * 860
        ry = row * 150
        if count <= perCol then rx = 410
        g = CreateObject("roSGNode", "Group")
        g.translation = [rx, ry]
        holder.appendChild(g)
        tile = NewPoster(g, "", "pkg:/images/tile_" + (i mod 4).ToStr() + ".png", 0, 0, 820, 130)
        locked = IsTrue(it.lock)
        soon = IsTrue(it.soon)
        if locked then tile.opacity = 0.45
        lbl = NewLabel(g, "", 30, 0, 560, 118, 46, m.ink, true)
        lbl.horizAlign = "left"
        lbl.text = Txt(it.l)
        if soon
            note = NewLabel(g, "", 560, 0, 240, 118, 34, m.ink, false)
            note.text = "coming soon"
        else if locked
            note = NewLabel(g, "", 560, 0, 240, 118, 34, m.ink, false)
            note.text = "locked"
        else
            stars = Num(it.stars, 0)
            for si = 0 to 2
                uri = "pkg:/images/star_empty.png"
                if si < stars then uri = "pkg:/images/star.png"
                NewPoster(g, "", uri, 590 + si * 70, 30, 64, 64)
            end for
        end if
        i = i + 1
    end for
end sub

' ---------- hud ----------

sub RenderHud(x as object)
    h = x.h
    if h = invalid then return
    belt = Txt(h.belt)
    if belt = "" then belt = "green"
    uri = "pkg:/images/kid_" + belt + ".png"
    ' The new art is the default; the phone can switch back to the old art.
    m.pilotWanted = (Txt(h.art) <> "old")
    m.kidUri = uri
    ' The soccer art pilot draws its own kid.
    if not IsTrue(m.pilot) and m.kid.uri <> uri then m.kid.uri = uri
    m.top.findNode("sumKid").uri = uri
    m.top.findNode("pairKid").uri = uri
    if m.kickKid <> invalid then m.kickKid.uri = uri
    m.top.findNode("hudName").text = Txt(h.n)
    m.pushes = Num(h.right, 0)
    if m.pushes > 7 then m.pushes = 7
    m.top.findNode("hudCoins").text = Txt(h.coins)
    qt = Num(h.qt, 0)
    hp = Num(h.hp, -1)
    if hp >= 0
        m.top.findNode("hudCount").text = "Boss round"
    else if qt > 0
        m.top.findNode("hudCount").text = "Q " + Txt(h.qn) + " of " + Txt(qt)
    else
        m.top.findNode("hudCount").text = ""
    end if
    streak = Num(h.streak, 0)
    if streak >= 2
        m.top.findNode("streak").text = Txt(streak) + " in a row!"
    else
        m.top.findNode("streak").text = ""
    end if
    hpGroup = m.top.findNode("hp")
    hpGroup.visible = (hp >= 0)
    if hp >= 0
        hpMax = Num(h.hpMax, 6)
        if hpMax < 1 then hpMax = 1
        if hp < 0 then hp = 0
        m.top.findNode("hpFill").width = Int(508 * hp / hpMax)
    end if
    m.musicOff = (h.music <> invalid and not IsTrue(h.music))
    SetMusicDuck(IsTrue(h.mic))
end sub

' ---------- question ----------

sub SetupGame(g as string)
    wantPilot = (m.pilotWanted = invalid or IsTrue(m.pilotWanted)) and (g = "soccer" or NLHas(g))
    if g = m.curGame and wantPilot = IsTrue(m.pilot) then return
    m.curGame = g
    m.pilot = wantPilot
    m.props.removeChildrenIndex(m.props.getChildCount(), 0)
    m.kid.removeChildrenIndex(m.kid.getChildCount(), 0)
    m.nlPoses = {}
    m.kid.visible = true
    m.kid.rotation = 0
    m.kid.scale = [1, 1]
    m.kid.opacity = 1
    m.kid.width = 300
    m.kid.height = 420
    m.kid.scaleRotateCenter = [150, 210]
    if m.kidUri <> invalid and m.kid.uri <> m.kidUri then m.kid.uri = m.kidUri
    if wantPilot and g = "soccer"
        SetupSoccerPilot()
    else if g = "soccer"
        m.bg.uri = "pkg:/images/bg_soccer.png"
        NewPoster(m.props, "goal", "pkg:/images/goal.png", 560, 380, 800, 336)
        NewPoster(m.props, "keeper", "pkg:/images/keeper.png", 840, 440, 240, 272)
        NewPoster(m.props, "ball", "pkg:/images/ball.png", 900, 900, 96, 96)
        PlayMusic("soccer")
    else if g = "boards" or g = "revenge"
        m.bg.uri = "pkg:/images/bg_dojo.png"
        ' Four boards, one above each answer.
        for side = 0 to 3
            bx = BoardX(side)
            NewPoster(m.props, "", "pkg:/images/holder.png", bx - 40, 440, 380, 200)
            NewPoster(m.props, "board" + side.ToStr(), "pkg:/images/board.png", bx, 330, 300, 360)
            tmp = NewPoster(m.props, "boardA" + side.ToStr(), "pkg:/images/board_l.png", bx, 330, 300, 360)
            tmp.opacity = 0
            tmp = NewPoster(m.props, "boardB" + side.ToStr(), "pkg:/images/board_r.png", bx, 330, 300, 360)
            tmp.opacity = 0
        end for
        PlayMusic("dojo")
    else if g = "baseball"
        m.bg.uri = "pkg:/images/bg_baseball.png"
        NewPoster(m.props, "pitcher", "pkg:/images/pitcher.png", 1400, 450, 260, 320)
        bb = NewPoster(m.props, "bb", "pkg:/images/baseball.png", 1390, 560, 64, 64)
        bb.opacity = 0
        bat = NewPoster(m.props, "bat", "pkg:/images/bat.png", 760, 640, 320, 72)
        bat.scaleRotateCenter = [30, 36]
        bat.rotation = 1.0
        PlayMusic("baseball")
    else if g = "basketball"
        m.bg.uri = "pkg:/images/bg_gym.png"
        NewPoster(m.props, "hoop", "pkg:/images/hoop.png", 1420, 330, 260, 310)
        NewPoster(m.props, "bball", "pkg:/images/basketball.png", 1180, 700, 90, 90)
        PlayMusic("soccer")
    else if g = "sumo"
        m.bg.uri = "pkg:/images/bg_sumo.png"
        NewPoster(m.props, "foe", "pkg:/images/keeper.png", 1000, 380, 300, 340)
        PlayMusic("dojo")
    else if g = "dodgeball"
        m.bg.uri = "pkg:/images/bg_court.png"
        NewPoster(m.props, "foe", "pkg:/images/keeper.png", 1360, 380, 300, 340)
        NewPoster(m.props, "dball", "pkg:/images/dodgeball.png", 1380, 460, 90, 90)
        PlayMusic("soccer")
    else if g = "kart"
        m.bg.uri = "pkg:/images/bg_track.png"
        NewPoster(m.props, "rival", "pkg:/images/kart_rival.png", 900, 690, 340, 240)
        NewPoster(m.props, "kart", "pkg:/images/kart_kid.png", 200, 790, 340, 240)
        PlayMusic("baseball")
    else if g = "ninja"
        m.bg.uri = "pkg:/images/bg_ninja.png"
        NewPoster(m.props, "target", "pkg:/images/target.png", 1440, 330, 340, 440)
        NewPoster(m.props, "star", "pkg:/images/shuriken.png", 1170, 640, 90, 90)
        m.stuck = 0
        PlayMusic("dojo")
    else if g = "boss"
        m.bg.uri = "pkg:/images/bg_boss.png"
        NewPoster(m.props, "sen", "pkg:/images/sensei.png", 1280, 440, 420, 520)
        tmp = NewPoster(m.props, "senOuch", "pkg:/images/sensei_ouch.png", 1280, 440, 420, 520)
        tmp.opacity = 0
        tmp = NewPoster(m.props, "senFall", "pkg:/images/sensei_fall.png", 1250, 560, 480, 400)
        tmp.opacity = 0
        NewPoster(m.props, "hat", "pkg:/images/hat.png", 1340, 400, 300, 130)
        PlayMusic("boss")
    end if
    if wantPilot and g <> "soccer" then NLSetup(g)
    ResetProps()
end sub

' Puts every prop back where a question starts.
sub ResetProps()
    g = m.curGame
    m.kid.rotation = 0
    m.kid.opacity = 1
    m.kid.scale = [1, 1]
    m.kid.visible = true
    if g = "soccer" and IsTrue(m.pilot)
        ResetSoccerPilot()
    else if g = "soccer"
        m.kid.translation = [330, 620]
        SetT("keeper", 840, 440, 0)
        SetT("ball", 900, 900, 0)
        n = m.top.findNode("ball")
        if n <> invalid then
            n.scale = [1, 1]
            n.rotation = 0
            n.scaleRotateCenter = [48, 48]
        end if
        n = m.top.findNode("goal")
        if n <> invalid then
            n.scale = [1, 1]
            n.scaleRotateCenter = [400, 168]
        end if
    else if g = "boards" or g = "revenge"
        m.kid.translation = [810, 560]
        for side = 0 to 3
            bx = BoardX(side)
            SetT("board" + side.ToStr(), bx, 330, 0)
            SetT("boardA" + side.ToStr(), bx, 330, 0)
            SetT("boardB" + side.ToStr(), bx, 330, 0)
            m.top.findNode("board" + side.ToStr()).opacity = 1
            m.top.findNode("boardA" + side.ToStr()).opacity = 0
            m.top.findNode("boardB" + side.ToStr()).opacity = 0
        end for
    else if g = "baseball"
        m.kid.translation = [620, 560]
        SetT("bat", 760, 640, 1.0)
        SetT("bb", 1390, 560, 0)
        m.top.findNode("bb").opacity = 0
        m.top.findNode("bb").scale = [1, 1]
    else if g = "basketball"
        m.kid.translation = [1060, 600]
        SetT("bball", 1180, 700, 0)
        m.top.findNode("bball").scale = [1, 1]
    else if g = "sumo"
        m.kid.translation = [640, 340]
        SetT("foe", 1000 + m.pushes * 70, 380, 0)
    else if g = "dodgeball"
        m.kid.translation = [300, 340]
        SetT("foe", 1360, 380, 0)
        SetT("dball", 1380, 460, 0)
        m.top.findNode("dball").opacity = 1
    else if g = "ninja"
        m.kid.translation = [1060, 600]
        SetT("star", 1170, 640, 0)
        m.top.findNode("star").opacity = 1
        m.top.findNode("star").scale = [1, 1]
    else if g = "kart"
        m.kid.visible = false
        SetT("rival", 900, 690, 0)
        SetT("kart", 200, 790, 0)
    else if g = "boss"
        m.kid.translation = [940, 600]
        SetT("sen", 1280, 440, 0)
        SetT("senOuch", 1280, 440, 0)
        SetT("hat", 1340, 400, 0)
        m.top.findNode("sen").opacity = 1
        m.top.findNode("senOuch").opacity = 0
        m.top.findNode("senFall").opacity = 0
        m.top.findNode("hat").opacity = 1
    end if
    if IsTrue(m.pilot) and g <> "soccer" then NLReset(g)
end sub

' ---------- new soccer art (the default; the phone can switch back to the old art) ----------
' Layered stadium, a kid and a penguin keeper with several poses each, a bulging net.

sub SetupSoccerPilot()
    m.bg.uri = "pkg:/images/sp_stadium_back.jpg"
    NewPoster(m.props, "spCrowd", "pkg:/images/sp_crowd_strip.png", 0, 300, 1920, 480)
    NewPoster(m.props, "spPitch", "pkg:/images/sp_pitch_front.jpg", 0, 560, 1920, 520)
    NewPoster(m.props, "goal", "pkg:/images/goal.png", 560, 380, 800, 336)
    NewPoster(m.props, "spNet", "pkg:/images/sp_goal_bulge.png", 560, 380, 800, 333)
    for each pose in ["ready", "dive_left", "dive_right", "catch"]
        p = NewPoster(m.props, "spK_" + pose, "pkg:/images/sp_keeper_" + pose + ".png", 791, 450, 338, 300)
        p.scaleRotateCenter = [169, 150]
    end for
    sh = NewPoster(m.props, "spShadow", "pkg:/images/sp_shadow.png", 0, 0, 110, 30)
    for i = 1 to 3
        t = NewPoster(m.props, "spTrail" + i.ToStr(), "pkg:/images/ball.png", 0, 0, 90, 90)
        t.scaleRotateCenter = [45, 45]
    end for
    b = NewPoster(m.props, "ball", "pkg:/images/ball.png", 0, 0, 90, 90)
    b.scaleRotateCenter = [45, 45]
    for each pose in ["runup", "kick", "cheer"]
        NewPoster(m.props, "spKid_" + pose, "pkg:/images/sp_kid_" + pose + ".png", 0, 0, 356, 367)
    end for
    m.kid.uri = "pkg:/images/sp_kid_ready.png"
    m.kid.width = 356
    m.kid.height = 367
    m.kid.scaleRotateCenter = [178, 184]
    PlayMusic("soccer")
end sub

sub ResetSoccerPilot()
    m.kid.translation = [250, 660]
    m.kid.opacity = 1
    for each pose in ["runup", "kick", "cheer"]
        SetOp("spKid_" + pose, 0)
    end for
    SetOp("spK_ready", 1)
    for each pose in ["dive_left", "dive_right", "catch"]
        SetOp("spK_" + pose, 0)
    end for
    SetT("spK_ready", 791, 450, 0)
    SetOp("goal", 1)
    SetOp("spNet", 0)
    SetT("spCrowd", 0, 300, 0)
    SetT("ball", 560, 930, 0)
    n = m.top.findNode("ball")
    if n <> invalid then n.scale = [1, 1]
    SetOp("ball", 1)
    SetT("spShadow", 550, 1000, 0)
    SetOp("spShadow", 1)
    for i = 1 to 3
        SetOp("spTrail" + i.ToStr(), 0)
    end for
end sub

' Left edge of board i (a 300-wide board centred over answer tile i).
function BoardX(i as integer) as integer
    return [255, 725, 1195, 1665][i mod 4] - 150
end function

sub SetOp(id as string, o as float)
    n = m.top.findNode(id)
    if n <> invalid then n.opacity = o
end sub

sub SetT(id as string, x as float, y as float, r as float)
    n = m.top.findNode(id)
    if n = invalid then return
    n.translation = [x, y]
    n.rotation = r
end sub

function TileRects(g as string, lay as string, lab as string) as object
    if lay = "pick4"
        if g = "soccer"
            return [[700, 286, 520, 146], [70, 456, 470, 170], [1380, 456, 470, 170], [700, 728, 520, 146]]
        end if
        if g = "kart" or g = "baseball"
            return [[30, 330, 450, 170], [500, 330, 450, 170], [970, 330, 450, 170], [1440, 330, 450, 170]]
        end if
        if g = "dodgeball" or g = "sumo" or g = "boards" or g = "revenge"
            ' A row along the bottom, clear of the players in the middle of the screen.
            return [[30, 815, 450, 160], [500, 815, 450, 160], [970, 815, 450, 160], [1440, 815, 450, 160]]
        end if
        if lab = "dir"
            ' North, West, East, South as a diamond
            return [[270, 500, 440, 160], [40, 680, 440, 160], [500, 680, 440, 160], [270, 860, 440, 160]]
        end if
        return [[40, 600, 440, 170], [500, 600, 440, 170], [40, 800, 440, 170], [500, 800, 440, 170]]
    else if lay = "pick2"
        if g = "boss"
            return [[40, 780, 440, 200], [500, 780, 440, 200]]
        end if
        return [[170, 790, 640, 190], [1110, 790, 640, 190]]
    end if
    return []
end function

' Biggest text size that fits a label in a tile: one line if it can, else two.
' Returns [size, lines].
function FitTileText(label as string, r as object, isDir as boolean) as object
    if isDir
        top = 42
        left = 20
    else
        top = 10
        left = 84
    end if
    avail = r[2] - left - 20
    boxH = r[3] - top - 22
    for each tryS in [50, 44, 38, 34]
        if Len(label) <= Int(avail / (tryS * 0.56)) and tryS * 1.3 <= boxH + 10 then return [tryS, 1]
    end for
    for each tryS in [40, 36, 32, 30, 28, 26]
        if Len(label) <= Int(avail / (tryS * 0.56)) * 2 and tryS * 2.4 <= boxH + 12 then return [tryS, 2]
    end for
    return [26, 2]
end function

sub BuildTiles()
    m.tiles = []
    for i = 0 to 3
        g = CreateObject("roSGNode", "Group")
        g.id = "tile" + i.ToStr()
        m.tilesGroup.appendChild(g)
        bgp = NewPoster(g, "tileBg" + i.ToStr(), "pkg:/images/tile_" + i.ToStr() + ".png", 0, 0, 400, 160)
        badge = NewPoster(g, "", "pkg:/images/badge.png", 10, 10, 64, 64)
        numL = NewLabel(g, "", 10, 10, 64, 64, 36, m.ink, true)
        cap = NewLabel(g, "", 0, 10, 390, 40, 30, m.ink, true)
        cap.horizAlign = "center"
        txtL = NewLabel(g, "", 20, 20, 360, 120, 48, m.ink, true)
        txtL.wrap = true
        txtL.maxLines = 2
        m.tiles.push({ group: g, bg: bgp, badge: badge, num: numL, cap: cap, txt: txtL })
    end for
end sub

' Each tile shows either a number badge or a direction word, never both.
sub LayoutTiles(g as string, lay as string, choices as object, lab as string)
    ' The phone picks the labels (numbers, or directions when the answers are number words).
    rects = TileRects(g, lay, lab)
    n = rects.Count()
    m.curLay = lay
    compass = ["NORTH", "WEST", "EAST", "SOUTH"]
    ' One text size for every tile, so no answer looks smaller than the others.
    shared = 50
    for i = 0 to n - 1
        if choices <> invalid and i < choices.Count()
            fit = FitTileText(Txt(choices[i]), rects[i], lab = "dir")
            if fit[0] < shared then shared = fit[0]
        end if
    end for
    for i = 0 to 3
        t = m.tiles[i]
        if i < n and choices <> invalid and i < choices.Count()
            r = rects[i]
            t.group.visible = true
            t.group.translation = [r[0], r[1]]
            t.group.scale = [1, 1]
            t.group.scaleRotateCenter = [r[2] / 2, r[3] / 2]
            t.bg.width = r[2]
            t.bg.height = r[3]
            t.bg.uri = "pkg:/images/tile_" + i.ToStr() + ".png"
            label = Txt(choices[i])
            isDir = (lab = "dir")
            t.badge.visible = not isDir
            t.num.visible = not isDir
            t.cap.visible = isDir
            t.cap.width = r[2]
            if isDir
                top = 42
                left = 20
            else
                top = 10
                left = 84
            end if
            avail = r[2] - left - 20
            boxH = r[3] - top - 22
            size = shared
            lines = 1
            if Len(label) > Int(avail / (size * 0.56)) then lines = 2
            t.txt.translation = [left, top]
            t.txt.width = avail
            t.txt.height = boxH
            t.txt.maxLines = lines
            t.txt.font = GetFont(size, true)
            t.txt.text = label
            if label = "Matched!" then t.group.opacity = 0.4
            if lay = "pick2"
                t.num.text = (i + 1).ToStr()
                if i = 0 then t.cap.text = "LEFT" else t.cap.text = "RIGHT"
            else
                t.num.text = (i + 1).ToStr()
                t.cap.text = compass[i]
            end if
        else
            t.group.visible = false
        end if
    end for
end sub

sub MarkTiles(pick as integer, ok as integer)
    for i = 0 to 3
        t = m.tiles[i]
        if i = ok
            t.bg.uri = "pkg:/images/tile_ok.png"
        else if i = pick
            t.bg.uri = "pkg:/images/tile_bad.png"
        else
            t.group.opacity = 0.5
        end if
    end for
end sub

sub RenderQuestion(x as object)
    ShowOnly("play")
    g = Txt(x.g)
    SetupGame(g)
    m.top.findNode("hudTitle").text = Txt(x.t)
    q = x.q
    if q = invalid then return
    qid = Num(q.id, -1)
    lay = Txt(q.lay)
    if qid <> m.curQ
        m.curQ = qid
        StopAnims()
        ClearOverlay()
        ResetProps()
        for each t in m.tiles
            t.group.opacity = 1
        end for
        pr = m.top.findNode("prompt")
        pr.text = Txt(q.p)
        ' Shrink long questions so they wrap onto two lines instead of "...".
        n = Len(pr.text)
        size = 80
        if n > 26 then size = 64
        if n > 34 then size = 54
        if n > 60 then size = 44
        pr.font = GetFont(size, true)
        m.top.findNode("sub").text = Txt(q.sub)
        LayoutTiles(g, lay, q.ch, Txt(q.lab))
        m.tileLay = lay
        say = m.top.findNode("sayBox")
        say.visible = (lay = "say")
        if lay = "say"
            say.translation = [0, 330]
            if g = "boss" then say.translation = [-420, 600]
            m.top.findNode("sayHint").text = "Say it in English!"
        end if
        StartTimer(Num(q.dur, 8000))
        PlaySfx("next")
    end if
    heard = Txt(q.heard)
    if heard <> ""
        m.top.findNode("heard").text = "I heard: " + Chr(34) + heard + Chr(34)
    else
        m.top.findNode("heard").text = ""
    end if
    ev = x.ev
    if ev <> invalid and Num(ev.id, -1) <> m.lastEv
        m.lastEv = Num(ev.id, -1)
        StopTimer()
        kind = Txt(ev.k)
        pick = Num(ev.pick, -1)
        ok = Num(ev.ok, -1)
        if lay <> "say" then MarkTiles(pick, ok)
        if kind = "miss" and IsTrue(ev.big)
            PlayMiss(Num(ev.sc, 0))
        else if kind = "miss"
            PlayOops()
        else
            PlayHit(g, kind, ok, lay)
        end if
    end if
end sub

sub RenderReveal(x as object)
    ShowOnly("reveal")
    StopTimer()
    StopAnims()
    ClearOverlay()
    rv = x.rv
    if rv = invalid then return
    lang = Txt(rv.lang)
    if lang <> ""
        m.top.findNode("rvLang").text = "In " + lang + ":"
    else
        m.top.findNode("rvLang").text = "The answer:"
    end if
    m.top.findNode("rvWord").text = Txt(rv.w)
    m.top.findNode("rvEn").text = Txt(rv.en)
end sub

sub RenderSummary(x as object)
    ShowOnly("sum")
    StopAnims()
    m.bg.uri = "pkg:/images/bg_menu.png"
    m.curGame = ""
    m.curQ = -1
    t = Txt(x.t)
    m.top.findNode("sumTitle").text = t
    m.top.findNode("sumTitleShadow").text = t
    m.top.findNode("sumSub").text = Txt(x.st)
    stars = Num(x.stars, 0)
    g = Txt(x.g)
    showStars = (g <> "boss" and g <> "revenge")
    m.top.findNode("sumStars").visible = showStars
    prog = x.prog
    if prog <> invalid and prog.Count() = 2
        m.top.findNode("sumProg").text = Txt(prog[0]) + " of " + Txt(prog[1]) + " test words mastered"
    end if
    a = Anim(1.6)
    for i = 0 to 2
        node = m.top.findNode("sumStar" + i.ToStr())
        if i < stars
            node.uri = "pkg:/images/star.png"
            t0 = 0.15 + i * 0.4
            AddInterp(a, "sumStar" + i.ToStr(), "scale", [0, t0 / 1.6, (t0 + 0.2) / 1.6, (t0 + 0.35) / 1.6, 1], [[0, 0], [0, 0], [1.4, 1.4], [1, 1], [1, 1]])
        else
            node.uri = "pkg:/images/star_empty.png"
            node.scale = [1, 1]
        end if
    end for
    PlayAnim(a)
    if showStars and stars > 0 then PlaySfx("cheer")
end sub

' ---------- timer bar ----------

sub StartTimer(dur as integer)
    m.qDur = dur
    m.clock.Mark()
    m.top.findNode("timerFill").width = 1312
    m.top.findNode("timerFill").color = m.sun
    m.top.findNode("timerBack").visible = true
    m.top.findNode("timerFill").visible = true
    m.tick.control = "start"
end sub

sub StopTimer()
    m.tick.control = "stop"
    m.top.findNode("timerBack").visible = false
    m.top.findNode("timerFill").visible = false
end sub

sub onTick()
    if m.qDur <= 0 then return
    left = m.qDur - m.clock.TotalMilliseconds()
    if left < 0 then left = 0
    fill = m.top.findNode("timerFill")
    fill.width = Int(1312 * left / m.qDur)
    if left < 3000
        fill.color = "0xE8453CFF"
    end if
end sub
