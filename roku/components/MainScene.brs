sub init()
    m.codeLabel = m.top.findNode("codeLabel")
    m.waitLabel = m.top.findNode("waitLabel")
    m.prompt = m.top.findNode("prompt")
    m.banner = m.top.findNode("banner")
    m.status = m.top.findNode("status")
    m.cards = []
    m.cards.push(m.top.findNode("card1"))
    m.cards.push(m.top.findNode("card2"))
    m.cards.push(m.top.findNode("card3"))
    m.cards.push(m.top.findNode("card4"))

    codeFont = CreateObject("roSGNode", "Font")
    codeFont.uri = "font:SystemFontFile"
    codeFont.size = 72
    bodyFont = CreateObject("roSGNode", "Font")
    bodyFont.uri = "font:SystemFontFile"
    bodyFont.size = 40
    smallFont = CreateObject("roSGNode", "Font")
    smallFont.uri = "font:SystemFontFile"
    smallFont.size = 28

    m.codeLabel.font = codeFont
    m.codeLabel.color = "0xFFF4C2FF"
    m.waitLabel.font = bodyFont
    m.waitLabel.color = "0xD5DDE8FF"
    m.prompt.font = bodyFont
    m.prompt.color = "0xFFFFFFFF"
    m.banner.font = codeFont
    m.banner.color = "0x9BE7A0FF"
    m.status.font = smallFont
    m.status.color = "0xF0C36AFF"
    for each card in m.cards
        card.font = bodyFont
        card.color = "0xFFFFFFFF"
    end for

    m.roomCode = RandomCode()
    m.lastRev = -1
    m.codeLabel.text = m.roomCode
    m.waitLabel.text = "waiting for phone"
    m.status.text = ""
    m.top.setFocus(true)

    task = CreateObject("roSGNode", "RelayTask")
    task.observeField("snapshotJson", "onSnapshot")
    task.observeField("statusText", "onStatus")
    task.relayUrl = RelayUrl()
    task.roomCode = m.roomCode
    task.control = "RUN"
    m.task = task
end sub

function RandomCode() as string
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    out = ""
    for i = 1 to 4
        n = Rnd(chars.Len())
        out = out + chars.Mid(n, 1)
    end for
    return out
end function

function FixtureJson() as string
    return "{""v"":1,""rev"":1,""screen"":""question"",""prompt"":""What is the Korean word for front stance?"",""choices"":[{""n"":1,""label"":""Ap Kubi"",""compass"":""North""},{""n"":2,""label"":""Dwi Kubi"",""compass"":""East""},{""n"":3,""label"":""Joon Kubi"",""compass"":""South""},{""n"":4,""label"":""Kima Seogi"",""compass"":""West""}],""tier"":null,""banner"":null}"
end function

function onKeyEvent(key as string, press as boolean) as boolean
    if press = false then return false
    if key = "OK"
        showSnapshot(ParseJson(FixtureJson()))
        m.status.text = "local fixture"
        return true
    end if
    return false
end function

sub onStatus()
    m.status.text = m.task.statusText
end sub

sub onSnapshot()
    raw = m.task.snapshotJson
    if raw = invalid or raw = "" then return
    parsed = ParseJson(raw)
    if parsed = invalid
        m.status.text = "bad snapshot"
        return
    end if
    showSnapshot(parsed)
end sub

sub showSnapshot(snap as object)
    if snap = invalid then return
    rev = snap.rev
    if rev = invalid then rev = 0
    if rev <= m.lastRev then return
    m.lastRev = rev
    screenName = snap.screen
    if screenName = invalid then screenName = ""
    if screenName = "idle"
        m.waitLabel.text = "waiting for phone"
        m.prompt.text = ""
        m.banner.text = ""
        clearCards()
        return
    end if
    m.waitLabel.text = ""
    promptText = snap.prompt
    if promptText = invalid then promptText = ""
    m.prompt.text = promptText
    clearCards()
    choices = snap.choices
    if choices <> invalid
        index = 0
        for each choice in choices
            if index < m.cards.Count()
                n = choice.n
                label = choice.label
                compass = choice.compass
                if n = invalid then n = ""
                if label = invalid then label = ""
                if compass = invalid then compass = ""
                m.cards[index].text = AsText(n) + "  " + label + "   " + compass
            end if
            index = index + 1
        end for
    end if
    bannerText = ""
    if snap.banner <> invalid and snap.banner <> ""
        bannerText = snap.banner
    else if snap.tier <> invalid
        bannerText = snap.tier
    end if
    m.banner.text = bannerText
end sub

function AsText(value as dynamic) as string
    if value = invalid then return ""
    kind = type(value)
    if kind = "String" or kind = "roString" then return value
    return value.ToStr()
end function

sub clearCards()
    for each card in m.cards
        card.text = ""
    end for
end sub
