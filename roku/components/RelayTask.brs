sub init()
    m.top.functionName = "pollLoop"
end sub

sub pollLoop()
    m.lastBody = ""
    m.port = CreateObject("roMessagePort")
    while true
        poll()
        sleep(500)
    end while
end sub

sub poll()
    base = m.top.relayUrl
    if base = invalid or base = "" or Instr(1, base, "REPLACE") > 0
        m.top.statusText = "relay not set yet"
        sleep(2000)
        return
    end if

    code = m.top.roomCode
    if code = invalid or code = ""
        m.top.statusText = "relay url missing"
        return
    end if

    if Right(base, 1) = "/" then base = Left(base, Len(base) - 1)
    url = base + "/rooms/" + code

    if m.port = invalid
        m.top.statusText = "relay error no port"
        return
    end if

    transfer = CreateObject("roUrlTransfer")
    if transfer = invalid
        m.top.statusText = "relay error no transfer"
        return
    end if

    transfer.SetCertificatesFile("common:/certs/ca-bundle.crt")
    transfer.InitClientCertificates()
    transfer.SetUrl(url)
    transfer.SetMessagePort(m.port)

    started = transfer.AsyncGetToString()
    if started = invalid or started = false
        m.top.statusText = "relay error start"
        return
    end if

    msg = wait(3000, m.port)
    if msg = invalid or type(msg) <> "roUrlEvent"
        transfer.AsyncCancel()
        m.top.statusText = "relay timeout"
        return
    end if

    http = msg.GetResponseCode()
    if http = invalid
        m.top.statusText = "relay error"
        return
    end if

    if http < 0
        reason = ""
        raw = msg.GetFailureReason()
        if raw <> invalid
            kind = type(raw)
            if kind = "roString" or kind = "String"
                reason = raw.Trim()
            end if
        end if
        text = "relay error " + http.ToStr()
        if reason <> "" then text = text + " " + reason
        m.top.statusText = text
        return
    end if

    body = msg.GetString()
    if http = 204
        m.top.statusText = "waiting"
        return
    end if
    if http <> 200
        m.top.statusText = "relay " + http.ToStr()
        return
    end if
    if body = invalid or body = ""
        m.top.statusText = "empty body"
        return
    end if
    if body <> m.lastBody
        parsed = ParseJson(body)
        if parsed = invalid
            m.top.statusText = "bad json"
            return
        end if
        rev = parsed.rev
        if rev = invalid
            m.top.statusText = "bad json"
            return
        end if
        m.lastBody = body
        m.top.snapshotJson = body
        m.top.statusText = "rev " + rev.ToStr()
    end if
end sub
