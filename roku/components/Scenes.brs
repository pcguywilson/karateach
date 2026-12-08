' Animations: hits, the noodle-web hero miss scene, celebrations, the Boss, and sound.

function Anim(dur as float) as object
    a = CreateObject("roSGNode", "Animation")
    a.duration = dur
    a.repeat = false
    a.easeFunction = "linear"
    a.addFields({ dur: dur })
    return a
end function

' times are in seconds from the start of the animation.
sub K(a as object, id as string, field as string, times as object, values as object)
    dur = a.dur
    keys = []
    vals = []
    if times[0] > 0
        keys.push(0.0)
        vals.push(values[0])
    end if
    for i = 0 to times.Count() - 1
        t = times[i] / dur
        if t > 1 then t = 1.0
        keys.push(t)
        vals.push(values[i])
    end for
    if times[times.Count() - 1] < dur
        keys.push(1.0)
        vals.push(values[values.Count() - 1])
    end if
    AddInterp(a, id, field, keys, vals)
end sub

sub AddInterp(a as object, id as string, field as string, keys as object, values as object)
    kind = "FloatFieldInterpolator"
    if field = "translation" or field = "scale" then kind = "Vector2DFieldInterpolator"
    interp = CreateObject("roSGNode", kind)
    interp.key = keys
    interp.keyValue = values
    interp.fieldToInterp = id + "." + field
    a.appendChild(interp)
end sub

sub PlayAnim(a as object)
    m.top.appendChild(a)
    m.anims.push(a)
    a.control = "start"
end sub

sub StopAnims()
    for each a in m.anims
        a.control = "stop"
        m.top.removeChild(a)
    end for
    m.anims = []
    for each t in m.sfxTimers
        t.control = "stop"
    end for
    m.sfxTimers = []
end sub

' ---------- overlay nodes, built once ----------

sub BuildOverlay()
    o = m.overlay
    dimRect = CreateObject("roSGNode", "Rectangle")
    dimRect.id = "ovDim"
    dimRect.width = 1920
    dimRect.height = 1080
    dimRect.color = "0x14213DFF"
    o.appendChild(dimRect)

    rig = CreateObject("roSGNode", "Group")
    rig.id = "rig"
    rig.translation = [800, -60]
    rig.scaleRotateCenter = [150, 0]
    o.appendChild(rig)
    NewPoster(rig, "rigHero", "pkg:/images/hero_swing.png", 0, 0, 300, 560)

    NewPoster(o, "flail", "pkg:/images/hero_flail.png", 800, 380, 320, 360)
    sizes = [[420, 420], [460, 360], [460, 380], [460, 380]]
    for i = 0 to 3
        NewPoster(o, "land" + i.ToStr(), "pkg:/images/land_" + i.ToStr() + ".png", 960 - sizes[i][0] / 2, 1020 - sizes[i][1], sizes[i][0], sizes[i][1])
    end for
    NewPoster(o, "fw0", "pkg:/images/fw_0.png", 200, 100, 400, 400)
    NewPoster(o, "fw1", "pkg:/images/fw_1.png", 1340, 80, 400, 400)
    NewPoster(o, "fw2", "pkg:/images/fw_2.png", 760, 420, 400, 400)
    NewPoster(o, "cannon", "pkg:/images/cannon.png", 40, 780, 320, 240)
    colors = ["0xE8453CFF", "0xFFD23FFF", "0x4CC3FFFF", "0x8BE07FFF", "0xF58A1FFF", "0xB48CFFFF", "0xFFFFFFFF"]
    for i = 0 to 29
        r = CreateObject("roSGNode", "Rectangle")
        r.id = "cf" + i.ToStr()
        r.width = 26
        r.height = 16
        r.color = colors[i mod colors.Count()]
        r.scaleRotateCenter = [13, 8]
        o.appendChild(r)
    end for
    ' Props for the quick-miss gags and the extra sparkle on right answers.
    NewPoster(o, "gPie", "pkg:/images/pie.png", 0, 0, 220, 140)
    NewPoster(o, "gBanana", "pkg:/images/banana.png", 0, 0, 220, 150)
    NewPoster(o, "gMelon", "pkg:/images/melon.png", 0, 0, 240, 200)
    NewPoster(o, "gFish", "pkg:/images/fish.png", 0, 0, 320, 160)
    for i = 0 to 2
        st = NewPoster(o, "gStar" + i.ToStr(), "pkg:/images/star.png", 0, 0, 90, 90)
        st.scaleRotateCenter = [45, 45]
    end for
    for i = 0 to 5
        NewPoster(o, "gCoin" + i.ToStr(), "pkg:/images/coin.png", 0, 0, 90, 90)
    end for
    m.top.findNode("gMelon").scaleRotateCenter = [120, 100]
    m.top.findNode("gFish").scaleRotateCenter = [300, 80]
    m.kickKid = NewPoster(o, "kickKid", "pkg:/images/kid_green.png", -400, 500, 300, 420)
    NewPoster(o, "ovBurst", "pkg:/images/burst_y.png", 700, 240, 520, 360)
    ' The pop-up word: a group holding a drop shadow, a thick dark outline (the word
    ' drawn 12 times around the edge) and the bright word on top. It moves and scales
    ' as one piece.
    tx = CreateObject("roSGNode", "Group")
    tx.id = "ovText"
    tx.translation = [0, 410]
    tx.scaleRotateCenter = [960, 100]
    o.appendChild(tx)
    m.popLabels = []
    font = PopFont(150)
    m.popLabels.push(PopLabel(tx, 0, 16, "0x0B1530AA", font))
    for i = 0 to 11
        ang = i * 3.14159 / 6
        m.popLabels.push(PopLabel(tx, Int(8 * Cos(ang)), Int(8 * Sin(ang)), "0x14213DFF", font))
    end for
    fg = PopLabel(tx, 0, 0, "0xFFD23FFF", font)
    fg.id = "ovTextFg"
    m.popLabels.push(fg)
    ' A light top half on the word, like a shine.
    shine = CreateObject("roSGNode", "Group")
    shine.clippingRect = [0, -60, 1920, 156]
    tx.appendChild(shine)
    m.popLabels.push(PopLabel(shine, 0, 0, "0xFFF3B0FF", font))
    ' Kept so older calls that move the shadow still find a node.
    sh = CreateObject("roSGNode", "Group")
    sh.id = "ovTextSh"
    o.appendChild(sh)
    ' Measures a word's width so long ones can be shrunk to fit on screen.
    m.popMeasure = CreateObject("roSGNode", "Label")
    m.popMeasure.font = font
    m.popMeasure.visible = false
    o.appendChild(m.popMeasure)
    m.popFit = 1.0
    m.popW = 0
    m.sfxTimers = []
    ClearOverlay()
end sub

sub ClearOverlay()
    for each child in m.overlay.getChildren(-1, 0)
        child.opacity = 0
    end for
    m.top.findNode("ovText").translation = [0, 410]
    m.top.findNode("rig").translation = [800, -60]
end sub

' Picks a cheer line, never the same as the last one shown.
function Cheer(pool as object) as string
    if m.lastCheer = invalid then m.lastCheer = ""
    pick = pool[Rnd(pool.Count()) - 1]
    if pick = m.lastCheer then pick = pool[(Rnd(pool.Count() - 1) + FindIdx(pool, pick)) mod pool.Count()]
    m.lastCheer = pick
    return pick
end function

function FindIdx(pool as object, v as string) as integer
    for i = 0 to pool.Count() - 1
        if pool[i] = v then return i
    end for
    return 0
end function

sub SetText(t as string)
    for each l in m.popLabels
        l.text = t
    end for
    ' Shrink a long word so it fits, with a margin, at its settled size (0.85).
    m.popMeasure.text = t
    w = m.popMeasure.boundingRect().width
    if w <= 0 then w = Len(t) * 95
    m.popW = w
    m.popFit = 1.0
    if w * 0.85 > 1760 then m.popFit = 1760 / (w * 0.85)
end sub

function PopLabel(parent as object, x as integer, y as integer, color as string, font as object) as object
    l = CreateObject("roSGNode", "Label")
    ' Taller than the 200 the word is centred in: a Label draws nothing when the
    ' font's line is taller than the box.
    l.translation = [x, y - 60]
    l.width = 1920
    l.height = 320
    l.font = font
    l.color = color
    l.horizAlign = "center"
    l.vertAlign = "center"
    parent.appendChild(l)
    return l
end function

' The chunky comic font for pop-up words (Luckiest Guy, Apache 2.0, see fonts/LICENSE.txt).
function PopFont(size as integer) as object
    f = CreateObject("roSGNode", "Font")
    f.uri = "pkg:/fonts/pop.ttf"
    f.size = size
    return f
end function

' Big word that pops in at time t0 and stays.
sub PopText(a as object, t0 as float, burst as string)
    K(a, "ovText", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
    K(a, "ovTextSh", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
    f = m.popFit
    K(a, "ovText", "scale", [t0, t0 + 0.18, t0 + 0.32], [[0.2 * f, 0.2 * f], [1.1 * f, 1.1 * f], [0.85 * f, 0.85 * f]])
    if burst <> ""
        b = m.top.findNode("ovBurst")
        b.uri = "pkg:/images/" + burst + ".png"
        b.translation = [700, 340]
        b.scaleRotateCenter = [0, 0]
        K(a, "ovBurst", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
        K(a, "ovBurst", "scale", [t0, t0 + 0.2, t0 + 0.35], [[0.1, 0.1], [1.2, 1.2], [1.0, 1.0]])
        K(a, "ovBurst", "rotation", [t0, t0 + 2.0], [0.0, 0.4])
    end if
end sub

' ---------- miss: the noodle-web hero ----------

sub PlayMiss(spot as integer)
    StopAnims()
    ClearOverlay()
    spot = spot mod 4
    SetText("BOING!")
    a = Anim(3.2)
    K(a, "ovDim", "opacity", [0.0, 0.3], [0.0, 0.55])
    K(a, "rig", "opacity", [0.0, 1.15, 1.16], [1.0, 1.0, 0.0])
    K(a, "rig", "rotation", [0.0, 0.45, 0.85, 1.15], [1.1, -0.5, 0.45, -0.1])
    K(a, "flail", "opacity", [1.15, 1.16, 1.98, 2.0], [0.0, 1.0, 1.0, 0.0])
    K(a, "flail", "translation", [1.15, 1.5, 2.0], [[800.0, 380.0], [820.0, 160.0], [800.0, 640.0]])
    K(a, "flail", "rotation", [1.15, 2.0], [0.0, 9.0])
    land = "land" + spot.ToStr()
    K(a, land, "opacity", [1.98, 2.0], [0.0, 1.0])
    K(a, land, "scale", [1.98, 2.1, 2.25], [[1.3, 0.6], [0.85, 1.2], [1.0, 1.0]])
    m.top.findNode("ovText").translation = [0, 200]
    PopText(a, 2.0, "")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.0)
    PlaySfxAt("snap", 1.15)
    PlaySfxAt("boing", 2.0)
end sub

' Quick miss: one of several silly gags, never the same one twice in a row.
' The hero cutscene is saved for now and then.
sub PlayOops()
    StopAnims()
    ClearOverlay()
    if m.curGame = "soccer" and IsTrue(m.pilot)
        SoccerSavePilot()
        return
    end if
    if m.lastOops = invalid then m.lastOops = -1
    gag = Rnd(6) - 1
    if gag = m.lastOops then gag = (gag + 1 + Rnd(5) - 1) mod 6
    m.lastOops = gag
    ' Where the kid is: a 300 x 420 poster. Some games hide him; use the middle then.
    kx = 810.0
    ky = 560.0
    hasKid = m.kid.visible
    if hasKid
        kx = m.kid.translation[0]
        ky = m.kid.translation[1]
    end if
    a = Anim(1.6)
    if gag = 0
        SetText(Cheer(["Oops!", "Whoops!", "Uh-oh!", "Not quite!"]))
        if hasKid then K(a, "kid", "rotation", [0.0, 0.15, 0.3, 0.45, 0.6], [0.0, 0.2, -0.2, 0.1, 0.0])
        PlaySfx("bonk")
    else if gag = 1
        ' A pie flies in from the side, splat, and slides down.
        SetText(Cheer(["SPLAT!", "PIE FACE!", "SPLOOSH!"]))
        K(a, "gPie", "opacity", [0.0], [1.0])
        K(a, "gPie", "translation", [0.0, 0.35, 0.5, 1.6], [[2000.0, ky - 40.0], [kx + 40.0, ky + 40.0], [kx + 40.0, ky + 40.0], [kx + 40.0, ky + 120.0]])
        if hasKid then K(a, "kid", "rotation", [0.35, 0.45, 0.6, 0.75], [0.0, -0.15, 0.1, 0.0])
        PlaySfxAt("whoosh", 0.0)
        PlaySfxAt("bonk", 0.35)
    else if gag = 2
        ' Banana peel: he slips, tips back and wobbles up again.
        SetText(Cheer(["WHOOPS!", "SLIPPY!", "WHOA!"]))
        K(a, "gBanana", "opacity", [0.0], [1.0])
        K(a, "gBanana", "translation", [0.0, 0.2, 0.45, 0.8], [[kx + 40.0, ky + 330.0], [kx + 40.0, ky + 330.0], [kx + 220.0, ky + 300.0], [kx + 420.0, ky + 340.0]])
        if hasKid
            K(a, "kid", "rotation", [0.2, 0.45, 0.9, 1.2, 1.35], [0.0, 1.1, 1.1, -0.15, 0.0])
            K(a, "kid", "translation", [0.2, 0.45, 0.9, 1.2], [[kx, ky], [kx - 40.0, ky + 60.0], [kx - 40.0, ky + 60.0], [kx, ky]])
        end if
        PlaySfxAt("whoosh", 0.2)
        PlaySfxAt("boing", 0.45)
    else if gag = 3
        ' A watermelon drops on his head and bounces away, stars circle.
        SetText(Cheer(["BONK!", "OOF!", "MELON HEAD!"]))
        K(a, "gMelon", "opacity", [0.0], [1.0])
        K(a, "gMelon", "translation", [0.0, 0.35, 0.6, 1.1], [[kx + 30.0, -260.0], [kx + 30.0, ky - 150.0], [kx + 260.0, ky - 330.0], [kx + 620.0, 1200.0]])
        K(a, "gMelon", "rotation", [0.35, 1.1], [0.0, -4.0])
        if hasKid then K(a, "kid", "scale", [0.35, 0.45, 0.6], [[1.0, 1.0], [1.08, 0.88], [1.0, 1.0]])
        DizzyStars(a, kx, ky, 0.4)
        PlaySfxAt("bonk", 0.35)
    else if gag = 4
        ' Dizzy: stars spin round his head while he wobbles.
        SetText(Cheer(["DIZZY!", "WOOZY!", "SO CLOSE!"]))
        if hasKid then K(a, "kid", "rotation", [0.0, 0.3, 0.6, 0.9, 1.2, 1.5], [0.0, 0.15, -0.15, 0.12, -0.1, 0.0])
        DizzyStars(a, kx, ky, 0.0)
        PlaySfx("boing")
    else
        ' A flying fish slaps past (a soft, silly one).
        SetText(Cheer(["FISHY!", "SPLISH!", "WHAT THE?!"]))
        K(a, "gFish", "opacity", [0.0], [1.0])
        K(a, "gFish", "translation", [0.0, 0.45, 0.9], [[-400.0, ky + 40.0], [kx - 20.0, ky + 60.0], [-400.0, ky - 200.0]])
        K(a, "gFish", "rotation", [0.0, 0.45, 0.9], [0.4, -0.3, 0.6])
        if hasKid then K(a, "kid", "rotation", [0.45, 0.55, 0.75, 0.9], [0.0, 0.25, -0.1, 0.0])
        PlaySfxAt("whoosh", 0.0)
        PlaySfxAt("snap", 0.45)
    end if
    PopText(a, 0.1, "")
    PlaceCheer()
    PlayAnim(a)
    if IsTrue(m.pilot) then NLOops(m.curGame)
end sub

' Three stars circling the head at (kx + 150, ky + 40), starting at t0.
sub DizzyStars(a as object, kx as float, ky as float, t0 as float)
    cx = kx + 105.0
    cy = ky - 20.0
    for i = 0 to 2
        id = "gStar" + i.ToStr()
        ts = []
        vs = []
        for j = 0 to 8
            ang = (j / 8.0) * 6.2832 + i * 2.0944
            ts.push(t0 + j * 0.14)
            vs.push([cx + 120.0 * Cos(ang), cy + 36.0 * Sin(ang)])
        end for
        K(a, id, "opacity", [t0, t0 + 0.01, t0 + 1.1], [0.0, 1.0, 1.0])
        K(a, id, "translation", ts, vs)
        K(a, id, "rotation", [t0, t0 + 1.12], [0.0, 6.0])
        K(a, id, "scale", [t0], [[0.6, 0.6]])
    end for
end sub

' A little extra on most right answers, so the wins don't all look the same.
sub HitExtra()
    if m.lastExtra = invalid then m.lastExtra = -1
    kind = Rnd(4) - 1
    if kind = m.lastExtra then kind = (kind + 1) mod 4
    m.lastExtra = kind
    if kind = 0 then return
    a = Anim(2.0)
    if kind = 1
        ' Coins pop up from the bottom and fall away.
        for i = 0 to 5
            id = "gCoin" + i.ToStr()
            x = 300.0 + i * 240.0 + Rnd(80)
            t0 = 0.3 + i * 0.07
            K(a, id, "opacity", [t0, t0 + 0.01], [0.0, 1.0])
            K(a, id, "translation", [t0, t0 + 0.45, t0 + 1.2], [[x, 1100.0], [x + 30.0, 640.0 + Rnd(120)], [x + 60.0, 1120.0]])
        end for
        PlaySfxAt("ding", 0.35)
    else if kind = 2
        ' Stars twinkle in the top corners.
        spots = [[160.0, 150.0], [1660.0, 170.0], [1500.0, 60.0]]
        for i = 0 to 2
            id = "gStar" + i.ToStr()
            t0 = 0.25 + i * 0.2
            K(a, id, "translation", [t0], [spots[i]])
            K(a, id, "opacity", [t0, t0 + 0.01, t0 + 1.0, t0 + 1.2], [0.0, 1.0, 1.0, 0.0])
            K(a, id, "scale", [t0, t0 + 0.2, t0 + 0.4, t0 + 0.6], [[0.2, 0.2], [1.4, 1.4], [1.0, 1.0], [1.3, 1.3]])
            K(a, id, "rotation", [t0, t0 + 1.2], [0.0, 3.0])
        end for
    else
        ' A shower of confetti from the top.
        for i = 0 to 29
            id = "cf" + i.ToStr()
            x = 40.0 + Rnd(1840)
            t0 = 0.2 + Rnd(40) / 100.0
            K(a, id, "opacity", [t0, t0 + 0.01], [0.0, 1.0])
            K(a, id, "translation", [t0, 2.0], [[x, -40.0], [x + Rnd(160) - 80, 1120.0]])
            K(a, id, "rotation", [t0, 2.0], [0.0, 4.0 + Rnd(8)])
        end for
    end if
    PlayAnim(a)
end sub

' ---------- right answers ----------

sub PlayHit(g as string, kind as string, ok as integer, lay as string)
    StopAnims()
    ClearOverlay()
    if kind = "bosshit"
        BossHit()
    else if kind = "bossfall"
        BossFall()
    else if g = "soccer" and IsTrue(m.pilot)
        SoccerGoalPilot(ok)
    else if g = "soccer"
        SoccerGoal(ok)
    else if g = "baseball"
        HomeRun()
    else if g = "boards" or g = "revenge"
        BoardBreak(ok)
    else if g = "basketball"
        Swish()
    else if g = "kart"
        Boost()
    else if g = "sumo"
        SumoPush()
    else if g = "dodgeball"
        Dodge()
    else if g = "ninja"
        StarThrow()
    else
        SetText(Cheer(["YES!","NICE!","GOT IT!","WAY TO GO!","AWESOME!","NAILED IT!","SUPER!","BOOM!"]))
        a = Anim(1.6)
        PopText(a, 0.1, "burst_y")
        PlayAnim(a)
        PlaySfxAt("ding", 0.0)
    end if
    if IsTrue(m.pilot) and g <> "soccer" then NLHit(g, kind, ok)
    PlaceCheer()
    if kind <> "bosshit" and kind <> "bossfall" then HitExtra()
end sub

' Where the cheer word goes in each game: a clear spot away from the question card,
' the answer tiles and the action. Returns the centre [x, y].
function CheerSpot() as object
    g = m.curGame
    lay = m.curLay
    if lay = invalid then lay = ""
    if g = "soccer" and IsTrue(m.pilot) then return [1480, 880]
    if g = "soccer" then return [560, 740]
    if g = "ninja" then return [1200, 430]
    if g = "basketball" then return [1150, 420]
    if g = "kart" then return [960, 600]
    if g = "baseball" and IsTrue(m.pilot) then return [960, 600]
    if g = "boss" then return [800, 400]
    if g = "dodgeball" or g = "sumo" or g = "boards" or g = "revenge" then return [960, 560]
    if lay = "pick4" then return [1400, 420]
    return [960, 560]
end function

' Moves the cheer word (and its burst) to the game's clear spot.
sub PlaceCheer()
    spot = CheerSpot()
    cx = spot[0]
    cy = spot[1]
    ' Keep the whole word on screen at its settled size.
    half = m.popW * 0.85 * m.popFit / 2 + 30
    if half > 960 then half = 960
    if cx < half then cx = half
    if cx > 1920 - half then cx = 1920 - half
    m.top.findNode("ovText").translation = [cx - 960, cy - 100]
    b = m.top.findNode("ovBurst")
    b.scaleRotateCenter = [260, 180]
    b.translation = [cx - 260, cy - 180]
end sub

' Soccer art pilot: run-up, kick, the ball flies with a trail, the penguin dives the
' wrong way, the net bulges, the ball drops in, the kid jumps and the crowd bounces.
sub SoccerGoalPilot(ok as integer)
    if ok < 0 or ok > 3 then ok = 0
    hits = [[920.0, 440.0], [690.0, 450.0], [1140.0, 450.0], [920.0, 556.0]]
    ' Keeper dive: pose, where he lands, and his tilt.
    dives = [["dive_right", [1130.0, 470.0]], ["dive_right", [1130.0, 480.0]], ["dive_left", [450.0, 480.0]], ["dive_left", [450.0, 470.0]]]
    hit = hits[ok]
    start = [560.0, 930.0]
    apex = [(start[0] + hit[0]) / 2, hit[1] - 120.0]
    SetText(Cheer(["GOAL!","SCORE!","WHAT A KICK!","IN THE NET!","GOOOAL!","TOP CORNER!","BACK OF THE NET!","UNSTOPPABLE!"]))
    a = Anim(2.6)
    ' The kid: run-up, kick, then a jump for joy.
    K(a, "kid", "opacity", [0.0, 0.01], [1.0, 0.0])
    K(a, "spKid_runup", "opacity", [0.0, 0.01, 0.3, 0.31], [0.0, 1.0, 1.0, 0.0])
    K(a, "spKid_runup", "translation", [0.0, 0.3], [[170.0, 660.0], [300.0, 660.0]])
    K(a, "spKid_kick", "opacity", [0.3, 0.31, 1.05, 1.06], [0.0, 1.0, 1.0, 0.0])
    K(a, "spKid_kick", "translation", [0.3], [[320.0, 660.0]])
    K(a, "spKid_cheer", "opacity", [1.05, 1.06], [0.0, 1.0])
    K(a, "spKid_cheer", "translation", [1.05, 1.3, 1.55, 1.8, 2.05], [[320.0, 660.0], [320.0, 560.0], [320.0, 660.0], [320.0, 590.0], [320.0, 660.0]])
    ' The ball: kicked at 0.35, a curving flight, into the net, drops inside.
    path = [start, apex, hit, [hit[0], hit[1] + 12.0], [hit[0], 600.0]]
    times = [0.35, 0.6, 0.85, 0.95, 1.3]
    K(a, "ball", "translation", times, path)
    K(a, "ball", "scale", [0.35, 0.85, 1.3], [[1.0, 1.0], [0.55, 0.55], [0.55, 0.55]])
    K(a, "ball", "rotation", [0.35, 0.85, 1.3], [0.0, -12.0, -14.0])
    ' A short fading trail behind the ball while it flies.
    for i = 1 to 3
        id = "spTrail" + i.ToStr()
        lag = i * 0.045
        K(a, id, "opacity", [0.35 + lag, 0.36 + lag, 0.85 + lag, 0.86 + lag], [0.0, 0.5 - i * 0.13, 0.5 - i * 0.13, 0.0])
        K(a, id, "translation", [0.35 + lag, 0.6 + lag, 0.85 + lag], [start, apex, hit])
        K(a, id, "scale", [0.35 + lag, 0.85 + lag], [[1.0 - i * 0.08, 1.0 - i * 0.08], [0.5, 0.5]])
    end for
    ' The ball's shadow slides toward the goal and shrinks, then goes.
    K(a, "spShadow", "translation", [0.35, 0.85], [[550.0, 1000.0], [hit[0] - 5.0, 690.0]])
    K(a, "spShadow", "scale", [0.35, 0.85], [[1.0, 1.0], [0.5, 0.5]])
    K(a, "spShadow", "opacity", [0.35, 0.85, 0.9], [1.0, 0.6, 0.0])
    ' The penguin dives the wrong way.
    d = dives[ok]
    K(a, "spK_ready", "opacity", [0.42, 0.43], [1.0, 0.0])
    K(a, "spK_" + d[0], "opacity", [0.42, 0.43], [0.0, 1.0])
    K(a, "spK_" + d[0], "translation", [0.42, 0.8, 1.4], [[791.0, 450.0], d[1], [d[1][0], 500.0]])
    ' The net bulges where the ball hits, then settles.
    K(a, "goal", "opacity", [0.85, 0.86, 1.4, 1.41], [1.0, 0.0, 0.0, 1.0])
    K(a, "spNet", "opacity", [0.85, 0.86, 1.4, 1.41], [0.0, 1.0, 1.0, 0.0])
    ' The crowd jumps.
    K(a, "spCrowd", "translation", [0.9, 1.05, 1.2, 1.35, 1.5, 1.65], [[0.0, 300.0], [0.0, 276.0], [0.0, 300.0], [0.0, 280.0], [0.0, 300.0], [0.0, 290.0]])
    PopText(a, 1.05, "burst_y")
    PlayAnim(a)
    PlaySfxAt("kick", 0.35)
    PlaySfxAt("cheer", 0.9)
end sub

' Soccer art pilot miss: the kick goes straight to the penguin, who hugs the ball.
sub SoccerSavePilot()
    SetText(Cheer(["SAVED!", "BLOCKED!", "NOPE!", "GOT IT!"]))
    a = Anim(1.6)
    K(a, "kid", "opacity", [0.0, 0.01], [1.0, 0.0])
    K(a, "spKid_kick", "opacity", [0.0, 0.01, 1.2, 1.21], [0.0, 1.0, 1.0, 0.0])
    K(a, "spKid_kick", "translation", [0.0], [[320.0, 660.0]])
    K(a, "kid", "opacity", [1.2, 1.21], [0.0, 1.0])
    K(a, "ball", "translation", [0.05, 0.45], [[560.0, 930.0], [915.0, 560.0]])
    K(a, "ball", "scale", [0.05, 0.45], [[1.0, 1.0], [0.6, 0.6]])
    K(a, "ball", "opacity", [0.45, 0.46], [1.0, 0.0])
    K(a, "spShadow", "opacity", [0.05, 0.4], [1.0, 0.0])
    K(a, "spK_ready", "opacity", [0.45, 0.46], [1.0, 0.0])
    K(a, "spK_catch", "opacity", [0.45, 0.46], [0.0, 1.0])
    K(a, "spK_catch", "scale", [0.45, 0.55, 0.7], [[1.0, 1.0], [1.08, 0.92], [1.0, 1.0]])
    PopText(a, 0.5, "")
    PlaceCheer()
    PlayAnim(a)
    PlaySfxAt("kick", 0.05)
    PlaySfxAt("bonk", 0.45)
end sub

sub SoccerGoal(ok as integer)
    if ok < 0 or ok > 3 then ok = 0
    ' Where the ball hits the net (top-left of the 96 px ball; it shrinks around its centre),
    ' always inside the goal mouth and clear of the answer tiles: top, left, right, bottom.
    hits = [[918.0, 432.0], [682.0, 442.0], [1142.0, 442.0], [918.0, 552.0]]
    ' The keeper always dives the wrong way, so the ball is never hidden behind him.
    dives = [[[1090.0, 500.0], -0.6], [[1090.0, 480.0], -0.7], [[590.0, 480.0], 0.7], [[590.0, 500.0], 0.6]]
    hit = hits[ok]
    apexX = (900.0 + hit[0]) / 2
    SetText(Cheer(["GOAL!","SCORE!","WHAT A KICK!","IN THE NET!","GOOOAL!","TOP CORNER!","BACK OF THE NET!","UNSTOPPABLE!"]))
    a = Anim(2.4)
    K(a, "kid", "translation", [0.0, 0.2, 0.5], [[330.0, 620.0], [420.0, 600.0], [380.0, 620.0]])
    K(a, "kid", "rotation", [0.0, 0.15, 0.4], [0.0, 0.2, 0.0])
    ' Kick, a curving flight, into the net, the net gives, then the ball drops inside.
    K(a, "ball", "translation", [0.2, 0.45, 0.75, 0.85, 1.25], [[900.0, 900.0], [apexX, hit[1] - 60.0], hit, [hit[0], hit[1] + 10.0], [hit[0], 592.0]])
    K(a, "ball", "scale", [0.2, 0.75, 1.25], [[1.0, 1.0], [0.55, 0.55], [0.55, 0.55]])
    K(a, "ball", "rotation", [0.2, 0.75, 1.25], [0.0, -10.0, -12.0])
    K(a, "goal", "scale", [0.7, 0.8, 0.95, 1.1], [[1.0, 1.0], [1.03, 1.06], [0.99, 0.98], [1.0, 1.0]])
    K(a, "keeper", "translation", [0.3, 0.7], [[840.0, 440.0], dives[ok][0]])
    K(a, "keeper", "rotation", [0.3, 0.7], [0.0, dives[ok][1]])
    PopText(a, 1.0, "burst_y")
    PlayAnim(a)
    PlaySfxAt("kick", 0.2)
    PlaySfxAt("cheer", 1.0)
end sub

sub BoardBreak(side as integer)
    if side < 0 then side = 0
    side = side mod 4
    bx = BoardX(side) * 1.0
    s = side.ToStr()
    ' He jumps beside the board, on the side toward the middle of the screen.
    kx = bx + 260
    lean = -0.35
    if side >= 2
        kx = bx - 260
        lean = 0.35
    end if
    SetText(Cheer(["KIHAP!","SMASH!","CRACK!","POWER!","HI-YAH!","CHOP!","BOARD BREAKER!","KA-RACK!"]))
    a = Anim(1.8)
    K(a, "kid", "translation", [0.0, 0.3, 0.45, 1.2], [[810.0, 560.0], [kx, 380.0], [kx, 420.0], [810.0, 560.0]])
    K(a, "kid", "rotation", [0.0, 0.3, 0.6], [0.0, lean, 0.0])
    K(a, "board" + s, "opacity", [0.44, 0.45], [1.0, 0.0])
    K(a, "boardA" + s, "opacity", [0.44, 0.45, 1.4, 1.8], [0.0, 1.0, 1.0, 0.0])
    K(a, "boardB" + s, "opacity", [0.44, 0.45, 1.4, 1.8], [0.0, 1.0, 1.0, 0.0])
    K(a, "boardA" + s, "translation", [0.45, 1.3], [[bx, 330.0], [bx - 220, 720.0]])
    K(a, "boardB" + s, "translation", [0.45, 1.3], [[bx, 330.0], [bx + 220, 720.0]])
    K(a, "boardA" + s, "rotation", [0.45, 1.3], [0.0, 1.3])
    K(a, "boardB" + s, "rotation", [0.45, 1.3], [0.0, -1.3])
    PopText(a, 0.45, "burst_r")
    PlayAnim(a)
    PlaySfxAt("crack", 0.45)
    PlaySfxAt("cheer", 0.55)
end sub

sub HomeRun()
    SetText(Cheer(["HOME RUN!","OUT OF HERE!","BIG HIT!","GONE!","GRAND SLAM!","CRUSHED IT!","BYE BYE BALL!","DINGER!"]))
    a = Anim(2.2)
    ' Where the pitch leaves the pitcher and where the bat meets it.
    rel = [1390.0, 560.0]
    hit = [860.0, 690.0]
    if IsTrue(m.pilot)
        rel = [1540.0, 640.0]
        hit = [500.0, 720.0]
    end if
    K(a, "bb", "opacity", [0.0, 0.01], [0.0, 1.0])
    K(a, "bb", "translation", [0.0, 0.5, 1.4], [rel, hit, [120.0, -160.0]])
    K(a, "bb", "scale", [0.5, 1.4], [[1.0, 1.0], [0.35, 0.35]])
    K(a, "bat", "rotation", [0.0, 0.42, 0.58, 0.9], [1.0, 1.0, -1.4, -1.7])
    K(a, "kid", "rotation", [0.4, 0.6, 1.0], [0.0, 0.18, 0.0])
    PopText(a, 0.6, "burst_y")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.0)
    PlaySfxAt("bat", 0.5)
    PlaySfxAt("cheer", 0.65)
end sub

sub Swish()
    SetText(Cheer(["SWISH!","ALL NET!","SLAM DUNK!","BUCKETS!","SPLASH!","NOTHING BUT NET!","BANG!","KABOOM!"]))
    a = Anim(2.0)
    K(a, "kid", "translation", [0.0, 0.2, 0.45], [[1060.0, 600.0], [1060.0, 540.0], [1060.0, 600.0]])
    K(a, "bball", "translation", [0.2, 0.6, 0.9, 1.1], [[1180.0, 700.0], [1360.0, 260.0], [1505.0, 470.0], [1505.0, 640.0]])
    K(a, "bball", "rotation", [0.2, 1.1], [0.0, -10.0])
    K(a, "bball", "scale", [0.2, 0.9], [[1.0, 1.0], [0.8, 0.8]])
    PopText(a, 0.95, "burst_y")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.2)
    PlaySfxAt("ding", 0.95)
    PlaySfxAt("cheer", 1.0)
end sub

' Ninja Stars: the kid throws a spinning star into the target.
sub StarThrow()
    SetText(Cheer(["THWACK!","BULLSEYE!","DEAD CENTER!","NINJA!","ZING!","SHING!","STEALTHY!","PERFECT AIM!"]))
    m.stuck = m.stuck + 1
    ty = 430 + ((m.stuck * 47) mod 200)
    tx = 1560 + ((m.stuck * 31) mod 80)
    a = Anim(1.8)
    K(a, "kid", "rotation", [0.0, 0.15, 0.35], [0.0, -0.25, 0.0])
    K(a, "star", "translation", [0.15, 0.55], [[1170.0, 640.0], [tx * 1.0, ty * 1.0]])
    K(a, "star", "rotation", [0.15, 0.55], [0.0, -18.0])
    K(a, "target", "rotation", [0.55, 0.65, 0.8, 0.95], [0.0, 0.05, -0.03, 0.0])
    PopText(a, 0.6, "burst_y")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.1)
    PlaySfxAt("crack", 0.55)
    PlaySfxAt("cheer", 0.7)
end sub

sub Boost()
    SetText(Cheer(["BOOST!","ZOOM!","TURBO!","PASS!","VROOM!","NITRO!","SEE YA!","SPEED DEMON!"]))
    a = Anim(2.0)
    K(a, "kart", "translation", [0.0, 0.25, 1.0, 1.6, 2.0], [[200.0, 790.0], [150.0, 790.0], [1300.0, 770.0], [1500.0, 790.0], [1500.0, 790.0]])
    K(a, "kart", "rotation", [0.25, 0.4, 1.0], [0.0, 0.08, 0.0])
    K(a, "rival", "rotation", [0.6, 0.75, 0.9, 1.05], [0.0, 0.15, -0.1, 0.0])
    K(a, "rival", "translation", [0.6, 1.2], [[900.0, 690.0], [820.0, 690.0]])
    PopText(a, 0.5, "burst_r")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.25)
    PlaySfxAt("cheer", 0.7)
end sub

sub SumoPush()
    SetText(Cheer(["PUSH!","OUT!","HEAVE!","SUMO POWER!","SHOVE!","OUT OF THE RING!","MIGHTY!","STOMP!"]))
    fx = 1000.0 + (m.pushes - 1) * 70
    tx = 1000.0 + m.pushes * 70
    a = Anim(1.8)
    K(a, "kid", "translation", [0.0, 0.25, 0.7, 1.2], [[640.0, 340.0], [720.0, 340.0], [tx - 300, 340.0], [640.0, 340.0]])
    K(a, "foe", "translation", [0.25, 0.7], [[fx, 380.0], [tx, 380.0]])
    K(a, "foe", "rotation", [0.25, 0.45, 0.7], [0.0, -0.2, 0.0])
    PopText(a, 0.3, "burst_y")
    PlayAnim(a)
    PlaySfxAt("bonk", 0.25)
    PlaySfxAt("cheer", 0.4)
end sub

sub Dodge()
    SetText(Cheer(["DODGE!","MISSED ME!","TOO QUICK!","WHOOSH!","DUCK!","NOPE!","TOO SLOW!","SO FAST!"]))
    a = Anim(2.0)
    K(a, "dball", "translation", [0.0, 0.5, 0.8, 1.3], [[1380.0, 460.0], [380.0, 560.0], [300.0, 640.0], [1420.0, 400.0]])
    K(a, "kid", "translation", [0.2, 0.45, 0.75], [[300.0, 340.0], [300.0, 120.0], [300.0, 340.0]])
    K(a, "foe", "rotation", [1.25, 1.4, 1.6], [0.0, -0.5, 0.0])
    PopText(a, 0.45, "burst_y")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.0)
    PlaySfxAt("bonk", 1.3)
    PlaySfxAt("cheer", 1.35)
end sub

sub BossHit()
    SetText(Cheer(["BONK!","POW!","BAM!","TAKE THAT!","KAPOW!"]))
    a = Anim(1.6)
    K(a, "kid", "translation", [0.0, 0.25, 0.6], [[940.0, 600.0], [1160.0, 540.0], [940.0, 600.0]])
    K(a, "sen", "opacity", [0.24, 0.25, 0.9, 0.91], [1.0, 0.0, 0.0, 1.0])
    K(a, "senOuch", "opacity", [0.24, 0.25, 0.9, 0.91], [0.0, 1.0, 1.0, 0.0])
    K(a, "senOuch", "translation", [0.25, 0.35, 0.45, 0.55, 0.65], [[1280.0, 440.0], [1310.0, 440.0], [1260.0, 440.0], [1300.0, 440.0], [1280.0, 440.0]])
    K(a, "hat", "translation", [0.25, 0.45, 0.7], [[1340.0, 400.0], [1340.0, 320.0], [1340.0, 400.0]])
    PopText(a, 0.25, "burst_r")
    PlayAnim(a)
    PlaySfxAt("bonk", 0.25)
end sub

sub BossFall()
    SetText("YOU WIN!")
    a = Anim(3.5)
    K(a, "kid", "translation", [0.0, 0.3, 0.8], [[940.0, 600.0], [1160.0, 520.0], [700.0, 600.0]])
    K(a, "sen", "rotation", [0.3, 1.2], [0.0, 12.5])
    K(a, "sen", "opacity", [1.19, 1.2], [1.0, 0.0])
    K(a, "senFall", "opacity", [1.19, 1.2], [0.0, 1.0])
    K(a, "senFall", "scale", [1.2, 1.35, 1.5], [[1.3, 0.6], [0.9, 1.15], [1.0, 1.0]])
    K(a, "hat", "translation", [0.3, 1.1], [[1340.0, 400.0], [1800.0, -260.0]])
    K(a, "hat", "rotation", [0.3, 1.1], [0.0, 9.0])
    PopText(a, 1.3, "burst_y")
    PlayAnim(a)
    PlaySfxAt("bonk", 0.3)
    PlaySfxAt("boing", 1.2)
    PlaySfxAt("cheer", 1.3)
end sub

' ---------- celebrations ----------

sub PlayCelebration(scene as integer, text as string)
    StopAnims()
    ClearOverlay()
    if scene <> 4 then scene = scene mod 4
    SetText(UCase(text))
    if scene = 4
        PlayPerfect()
        return
    end if
    a = Anim(3.0)
    K(a, "ovDim", "opacity", [0.0, 0.2], [0.0, 0.35])
    if scene = 0
        K(a, "cannon", "opacity", [0.0], [1.0])
        K(a, "cannon", "translation", [0.0, 0.1, 0.3], [[40.0, 780.0], [0.0, 820.0], [40.0, 780.0]])
        for i = 0 to 29
            x = 200.0 + Rnd(1600)
            y = 40.0 + Rnd(360)
            id = "cf" + i.ToStr()
            K(a, id, "opacity", [0.0], [1.0])
            K(a, id, "translation", [0.05, 0.6, 3.0], [[300.0, 820.0], [x, y], [x + Rnd(200) - 100, 1200.0]])
            K(a, id, "rotation", [0.05, 3.0], [0.0, 6.0 + Rnd(12)])
        end for
        PopText(a, 0.3, "")
    else if scene = 1
        K(a, "kickKid", "opacity", [0.0], [1.0])
        K(a, "kickKid", "translation", [0.2, 1.6], [[-400.0, 560.0], [2200.0, 160.0]])
        K(a, "kickKid", "rotation", [0.2, 1.6], [0.0, 0.5])
        PopText(a, 0.8, "burst_y")
    else if scene = 2
        ids = ["fw0", "fw1", "fw2", "fw0", "fw1"]
        starts = [0.1, 0.5, 0.9, 1.5, 1.9]
        ' Each firework bursts twice; keys must rise in time, so build one track per node.
        for n = 0 to 2
            id = "fw" + n.ToStr()
            t1 = starts[n]
            if n < 2
                t2 = starts[n + 3]
                K(a, id, "scale", [t1, t1 + 0.4, t2 - 0.01, t2, t2 + 0.4], [[0.1, 0.1], [1.3, 1.3], [1.3, 1.3], [0.1, 0.1], [1.3, 1.3]])
                K(a, id, "opacity", [t1, t1 + 0.01, t1 + 0.5, t2, t2 + 0.01, t2 + 0.6], [0.0, 1.0, 0.0, 0.0, 1.0, 0.0])
            else
                K(a, id, "scale", [t1, t1 + 0.4], [[0.1, 0.1], [1.3, 1.3]])
                K(a, id, "opacity", [t1, t1 + 0.01, t1 + 0.6], [0.0, 1.0, 0.0])
            end if
        end for
        PopText(a, 0.2, "")
    else
        m.top.findNode("rig").translation = [1200, -60]
        K(a, "rig", "opacity", [0.0], [1.0])
        K(a, "rig", "rotation", [0.0, 0.8, 1.6, 2.4], [-1.0, 0.35, -0.2, 0.1])
        K(a, "kickKid", "opacity", [0.0], [1.0])
        K(a, "kickKid", "translation", [0.0, 0.8, 1.4], [[700.0, 640.0], [900.0, 260.0], [700.0, 640.0]])
        PopText(a, 0.8, "burst_y")
    end if
    PlayAnim(a)
    PlaySfxAt("fanfare", 0.0)
end sub

' A perfect game: everything at once and for longer. Confetti from the cannon,
' fireworks bursting again and again, the kid flying across, and the big text.
sub PlayPerfect()
    a = Anim(5.5)
    K(a, "ovDim", "opacity", [0.0, 0.3], [0.0, 0.45])
    K(a, "cannon", "opacity", [0.0], [1.0])
    K(a, "cannon", "translation", [0.0, 0.1, 0.3, 1.6, 1.7, 1.9], [[40.0, 780.0], [0.0, 820.0], [40.0, 780.0], [40.0, 780.0], [0.0, 820.0], [40.0, 780.0]])
    for i = 0 to 29
        x = 200.0 + Rnd(1600)
        y = 40.0 + Rnd(360)
        t0 = 0.05
        if i mod 2 = 1 then t0 = 1.65
        id = "cf" + i.ToStr()
        K(a, id, "opacity", [0.0], [1.0])
        K(a, id, "translation", [t0, t0 + 0.6, 5.5], [[300.0, 820.0], [x, y], [x + Rnd(300) - 150, 1200.0]])
        K(a, id, "rotation", [t0, 5.5], [0.0, 8.0 + Rnd(14)])
    end for
    for n = 0 to 2
        id = "fw" + n.ToStr()
        times = []
        scales = []
        fades = []
        fadeVals = []
        for b = 0 to 3
            t = 0.4 + n * 0.35 + b * 1.2
            times.Append([t - 0.01, t, t + 0.4])
            scales.Append([[0.1, 0.1], [0.1, 0.1], [1.4, 1.4]])
            fades.Append([t - 0.01, t, t + 0.6])
            fadeVals.Append([0.0, 1.0, 0.0])
        end for
        K(a, id, "scale", times, scales)
        K(a, id, "opacity", fades, fadeVals)
    end for
    K(a, "kickKid", "opacity", [0.0], [1.0])
    K(a, "kickKid", "translation", [1.2, 2.6, 2.7, 4.1], [[-400.0, 640.0], [2200.0, 160.0], [2200.0, 640.0], [-400.0, 160.0]])
    K(a, "kickKid", "rotation", [1.2, 2.6, 2.7, 4.1], [0.0, 0.5, 0.0, -0.5])
    PopText(a, 0.3, "burst_y")
    PlayAnim(a)
    PlaySfxAt("fanfare", 0.0)
    PlaySfxAt("cheer", 1.6)
    PlaySfxAt("fanfare", 3.4)
end sub

' ---------- sound ----------

sub InitSounds()
    m.sfx = {}
    names = ["kick", "cheer", "crack", "bat", "boing", "snap", "whoosh", "bonk", "fanfare", "ding", "next"]
    for each n in names
        s = CreateObject("roSGNode", "SoundEffect")
        s.uri = "pkg:/sounds/" + n + ".wav"
        s.volume = 80
        m.sfx[n] = s
        m.top.appendChild(s)
    end for
    m.music = CreateObject("roSGNode", "Audio")
    m.top.appendChild(m.music)
    m.musicName = ""
    m.musicDucked = false
end sub

sub PlaySfx(name as string)
    s = m.sfx[name]
    if s <> invalid then s.control = "play"
end sub

sub PlaySfxAt(name as string, t as float)
    if t <= 0.01
        PlaySfx(name)
        return
    end if
    tm = CreateObject("roSGNode", "Timer")
    tm.duration = t
    tm.repeat = false
    tm.addFields({ sfx: name })
    tm.observeField("fire", "onSfxTimer")
    m.top.appendChild(tm)
    m.sfxTimers.push(tm)
    tm.control = "start"
end sub

sub onSfxTimer(evt as object)
    tm = evt.getRoSGNode()
    if tm = invalid then return
    PlaySfx(tm.sfx)
    m.top.removeChild(tm)
end sub

sub PlayMusic(name as string)
    if name = m.musicName then return
    m.musicName = name
    m.musicPos = 0
    content = CreateObject("roSGNode", "ContentNode")
    content.url = "pkg:/sounds/music_" + name + ".mp3"
    content.streamFormat = "mp3"
    m.music.content = content
    m.music.loop = true
    if not m.musicDucked then m.music.control = "play"
end sub

' The phone mic hears the TV, so music pauses while it listens. It also pauses
' while the voice talks.
sub SetMusicDuck(on as boolean)
    m.micOn = on
    UpdateMusic()
end sub

sub UpdateMusic()
    on = IsTrue(m.micOn) or IsTrue(m.voiceOn) or IsTrue(m.musicOff) or IsTrue(m.clipOn)
    if on = m.musicDucked then return
    m.musicDucked = on
    if m.musicName = "" then return
    ' Roku plays one audio stream at a time, and a paused stream still holds it,
    ' so the music is stopped (not paused) while the voice talks, then picks up
    ' where it left off.
    if on
        m.musicPos = m.music.position
        m.music.control = "stop"
    else
        m.music.control = "play"
        if m.musicPos <> invalid and m.musicPos > 1 then m.music.seek = m.musicPos
    end if
end sub

' Spoken words: the phone sends a list of clip addresses; they play here in order.
sub PlayVoice(say as object)
    if say = invalid then return
    id = Num(say.id, -1)
    if id = m.lastSay then return
    m.lastSay = id
    m.voice.control = "stop"
    urls = say.urls
    if urls = invalid or urls.Count() = 0
        m.voiceOn = false
        UpdateMusic()
        return
    end if
    content = CreateObject("roSGNode", "ContentNode")
    for each u in urls
        ' Prefer the copy packed into the channel: .../karateach/audio/x.mp3 -> pkg:/audio/x.mp3
        local = ""
        at = Instr(1, u, "/audio/")
        if at > 0 then local = "pkg:" + Mid(u, at)
        item = content.createChild("ContentNode")
        ' Every clip is packed into the channel (roFileSystem can't be used here,
        ' on the render thread, so the packed copy is trusted).
        if local <> ""
            item.url = local
        else
            item.url = u
        end if
        item.streamFormat = "mp3"
    end for
    print "voice play "; urls.Count(); " "; urls[0]
    m.voice.contentIsPlaylist = true
    m.voice.content = content
    m.voiceOn = true
    UpdateMusic()
    m.voiceRetry = 0
    m.voice.control = "play"
end sub

sub onVoiceState()
    st = m.voice.state
    print "voice state "; st; " "; m.voice.errorMsg
    if st = "error" and Instr(1, m.voice.errorMsg, "only one") > 0 and m.voiceRetry < 3
        ' The music has not let go of the player yet: try again in a moment.
        m.voiceRetry = m.voiceRetry + 1
        m.music.control = "stop"
        m.voice.control = "play"
        return
    end if
    if st = "finished" or st = "stopped" or st = "error"
        if m.voiceOn
            m.voiceOn = false
            UpdateMusic()
        end if
    end if
end sub

' ---------- story breaks ----------
' The phone sends the whole scene: a background, actors (images with a start
' place and size), keyframes for each actor, sounds, and a caption.
sub RenderStory(x as object)
    ShowOnly("story")
    st = x.st
    if st = invalid then return
    id = Num(st.id, -1)
    if id = m.lastStory then return
    m.lastStory = id
    StopAnims()
    ClearOverlay()
    m.top.findNode("storyBg").uri = "pkg:/images/" + Txt(st.bg) + ".png"
    cap = m.top.findNode("storyCap")
    cap.font = GetFont(42, true)
    cap.color = "0xFFFFFFFF"
    cap.text = Txt(st.cap)
    group = m.top.findNode("storyActors")
    group.removeChildrenIndex(group.getChildCount(), 0)
    if st.actors <> invalid
        for each ac in st.actors
            img = Txt(ac.img)
            uri = "pkg:/images/" + img + ".png"
            if img = "KID" then uri = m.kid.uri
            p = NewPoster(group, "st_" + Txt(ac.n), uri, Num(ac.x, 0), Num(ac.y, 0), Num(ac.w, 100), Num(ac.h, 100))
            if ac.o <> invalid then p.opacity = ac.o
        end for
    end if
    a = Anim(Num(st.dur, 6) * 1.0)
    if st.keys <> invalid
        for each kf in st.keys
            times = []
            for each t in kf[2]
                times.push(t * 1.0)
            end for
            vals = []
            for each v in kf[3]
                if type(v) = "roArray"
                    vals.push([v[0] * 1.0, v[1] * 1.0])
                else
                    vals.push(v * 1.0)
                end if
            end for
            K(a, "st_" + Txt(kf[0]), Txt(kf[1]), times, vals)
        end for
    end if
    PlayAnim(a)
    if st.sfx <> invalid
        for each sf in st.sfx
            PlaySfxAt(Txt(sf[0]), sf[1] * 1.0)
        end for
    end if
end sub

' ---------- real video clips ----------
sub RenderVideo(x as object)
    ShowOnly("video")
    v = x.vid
    if v = invalid then return
    ' Only the game's own clips play, never a video from anywhere else.
    if Left(LCase(Txt(v.url)), Len(VideoHome())) <> VideoHome()
        print "clip refused "; Txt(v.url)
        return
    end if
    id = Num(v.id, -1)
    if id = m.lastClip then return
    m.lastClip = id
    StopAnims()
    ClearOverlay()
    t = m.top.findNode("videoTitle")
    t.font = GetFont(50, true)
    t.color = "0xFFD23FFF"
    t.text = Txt(v.title)
    c = m.top.findNode("videoCredit")
    c.font = GetFont(26, false)
    c.color = "0xC8D0E0FF"
    c.text = Txt(v.credit)
    ' Reaction clips fill the screen; story videos sit under a title.
    clip = m.top.findNode("clip")
    if IsTrue(v.full)
        clip.translation = [0, 0]
        clip.width = 1920
        clip.height = 1080
    else
        clip.translation = [320, 150]
        clip.width = 1280
        clip.height = 810
    end if
    ' Roku plays one stream at a time: the music and the voice stop first.
    m.voice.control = "stop"
    m.voiceOn = false
    m.clipOn = true
    UpdateMusic()
    clip = m.top.findNode("clip")
    content = CreateObject("roSGNode", "ContentNode")
    content.url = Txt(v.url)
    content.streamFormat = "mp4"
    clip.content = content
    if not IsTrue(m.clipWatched)
        clip.observeField("state", "onClipState")
        m.clipWatched = true
    end if
    m.clipRetry = 0
    clip.control = "play"
    print "clip play "; content.url
end sub

function VideoHome() as string
    return "https://pcguywilson.github.io/karateach/videos/"
end function

sub StopClip()
    if not IsTrue(m.clipOn) then return
    m.top.findNode("clip").control = "stop"
    m.clipOn = false
    UpdateMusic()
end sub

sub onClipState()
    clip = m.top.findNode("clip")
    print "clip state "; clip.state; " "; clip.errorMsg
    if clip.state = "error" and m.clipRetry < 3 and IsTrue(m.clipOn)
        m.clipRetry = m.clipRetry + 1
        m.music.control = "stop"
        clip.control = "play"
    end if
end sub
