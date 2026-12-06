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
    m.kickKid = NewPoster(o, "kickKid", "pkg:/images/kid_green.png", -400, 500, 300, 420)
    NewPoster(o, "ovBurst", "pkg:/images/burst_y.png", 700, 240, 520, 360)
    sh = NewLabel(o, "ovTextSh", 8, 418, 1920, 200, 150, "0x14213DFF", true)
    sh.scaleRotateCenter = [960, 100]
    tx = NewLabel(o, "ovText", 0, 410, 1920, 200, 150, "0xFFD23FFF", true)
    tx.scaleRotateCenter = [960, 100]
    m.sfxTimers = []
    ClearOverlay()
end sub

sub ClearOverlay()
    for each child in m.overlay.getChildren(-1, 0)
        child.opacity = 0
    end for
    m.top.findNode("ovText").translation = [0, 410]
    m.top.findNode("ovTextSh").translation = [8, 418]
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
    m.top.findNode("ovText").text = t
    m.top.findNode("ovTextSh").text = t
end sub

' Big word that pops in at time t0 and stays.
sub PopText(a as object, t0 as float, burst as string)
    K(a, "ovText", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
    K(a, "ovTextSh", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
    K(a, "ovText", "scale", [t0, t0 + 0.18, t0 + 0.32], [[0.2, 0.2], [1.25, 1.25], [1.0, 1.0]])
    K(a, "ovTextSh", "scale", [t0, t0 + 0.18, t0 + 0.32], [[0.2, 0.2], [1.25, 1.25], [1.0, 1.0]])
    if burst <> ""
        b = m.top.findNode("ovBurst")
        b.uri = "pkg:/images/" + burst + ".png"
        b.translation = [700, 340]
        K(a, "ovBurst", "opacity", [t0, t0 + 0.01], [0.0, 1.0])
        K(a, "ovBurst", "scale", [t0, t0 + 0.2, t0 + 0.35], [[0.1, 0.1], [1.5, 1.5], [1.3, 1.3]])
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
    m.top.findNode("ovTextSh").translation = [8, 208]
    PopText(a, 2.0, "")
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.0)
    PlaySfxAt("snap", 1.15)
    PlaySfxAt("boing", 2.0)
end sub

' Quick miss: the kid wobbles and "Oops!" pops up. The hero cutscene is saved for now and then.
sub PlayOops()
    StopAnims()
    ClearOverlay()
    SetText("Oops!")
    a = Anim(1.4)
    K(a, "kid", "rotation", [0.0, 0.15, 0.3, 0.45, 0.6], [0.0, 0.2, -0.2, 0.1, 0.0])
    m.top.findNode("ovText").translation = [0, 200]
    m.top.findNode("ovTextSh").translation = [8, 208]
    PopText(a, 0.05, "")
    PlayAnim(a)
    PlaySfx("bonk")
end sub

' ---------- right answers ----------

sub PlayHit(g as string, kind as string, ok as integer, lay as string)
    StopAnims()
    ClearOverlay()
    if kind = "bosshit"
        BossHit()
    else if kind = "bossfall"
        BossFall()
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
        SetText(Cheer(["YES!","NICE!","GOT IT!","WAY TO GO!","AWESOME!"]))
        a = Anim(1.6)
        PopText(a, 0.1, "burst_y")
        PlayAnim(a)
        PlaySfxAt("ding", 0.0)
    end if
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
    SetText(Cheer(["GOAL!","SCORE!","WHAT A KICK!","IN THE NET!","GOOOAL!"]))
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
    ' The cheer pops up beside the goal, not over it, so the ball stays in view in the net.
    m.top.findNode("ovBurst").translation = [300, 560]
    m.top.findNode("ovText").translation = [-380, 640]
    m.top.findNode("ovTextSh").translation = [-372, 648]
    PlayAnim(a)
    PlaySfxAt("kick", 0.2)
    PlaySfxAt("cheer", 1.0)
end sub

sub BoardBreak(side as integer)
    if side < 0 or side > 1 then side = 0
    bx = 360.0 + side * 900
    s = side.ToStr()
    kx = bx + 280
    lean = -0.35
    if side = 1
        kx = bx - 260
        lean = 0.35
    end if
    SetText(Cheer(["KIHAP!","SMASH!","CRACK!","POWER!","HI-YAH!"]))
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
    SetText(Cheer(["HOME RUN!","OUT OF HERE!","BIG HIT!","GONE!","GRAND SLAM!"]))
    a = Anim(2.2)
    K(a, "bb", "opacity", [0.0, 0.01], [0.0, 1.0])
    K(a, "bb", "translation", [0.0, 0.5, 1.4], [[1390.0, 560.0], [860.0, 690.0], [120.0, -160.0]])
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
    SetText(Cheer(["SWISH!","ALL NET!","SLAM DUNK!","BUCKETS!","SPLASH!"]))
    a = Anim(2.0)
    K(a, "kid", "translation", [0.0, 0.2, 0.45], [[1060.0, 600.0], [1060.0, 540.0], [1060.0, 600.0]])
    K(a, "bball", "translation", [0.2, 0.6, 0.9, 1.1], [[1180.0, 700.0], [1360.0, 260.0], [1505.0, 470.0], [1505.0, 640.0]])
    K(a, "bball", "rotation", [0.2, 1.1], [0.0, -10.0])
    K(a, "bball", "scale", [0.2, 0.9], [[1.0, 1.0], [0.8, 0.8]])
    PopText(a, 0.95, "burst_y")
    m.top.findNode("ovText").translation = [-300, 120]
    m.top.findNode("ovTextSh").translation = [-292, 128]
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.2)
    PlaySfxAt("ding", 0.95)
    PlaySfxAt("cheer", 1.0)
end sub

' Ninja Stars: the kid throws a spinning star into the target.
sub StarThrow()
    SetText(Cheer(["THWACK!","BULLSEYE!","DEAD CENTER!","NINJA!","ZING!"]))
    m.stuck = m.stuck + 1
    ty = 430 + ((m.stuck * 47) mod 200)
    tx = 1560 + ((m.stuck * 31) mod 80)
    a = Anim(1.8)
    K(a, "kid", "rotation", [0.0, 0.15, 0.35], [0.0, -0.25, 0.0])
    K(a, "star", "translation", [0.15, 0.55], [[1170.0, 640.0], [tx * 1.0, ty * 1.0]])
    K(a, "star", "rotation", [0.15, 0.55], [0.0, -18.0])
    K(a, "target", "rotation", [0.55, 0.65, 0.8, 0.95], [0.0, 0.05, -0.03, 0.0])
    PopText(a, 0.6, "burst_y")
    m.top.findNode("ovText").translation = [-300, 120]
    m.top.findNode("ovTextSh").translation = [-292, 128]
    PlayAnim(a)
    PlaySfxAt("whoosh", 0.1)
    PlaySfxAt("crack", 0.55)
    PlaySfxAt("cheer", 0.7)
end sub

sub Boost()
    SetText(Cheer(["BOOST!","ZOOM!","TURBO!","PASS!","VROOM!"]))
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
    SetText(Cheer(["PUSH!","OUT!","HEAVE!","SUMO POWER!","SHOVE!"]))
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
    SetText(Cheer(["DODGE!","MISSED ME!","TOO QUICK!","WHOOSH!","DUCK!"]))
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
    m.top.findNode("ovText").translation = [-380, 60]
    m.top.findNode("ovTextSh").translation = [-372, 68]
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
    scene = scene mod 4
    SetText(UCase(text))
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
