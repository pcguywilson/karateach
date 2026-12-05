#!/bin/sh
# Saves a TV screenshot to $1 (needs ROKU_IP, ROKU_DEV_PASS)
p=$(curl -s --digest -u rokudev:$ROKU_DEV_PASS -F mysubmit=Screenshot -F passwd= -F archive= http://$ROKU_IP/plugin_inspect | grep -oE 'pkgs/dev\.[a-z]+\?time=[0-9]+' | head -1)
curl -s --digest -u rokudev:$ROKU_DEV_PASS -o "$1" "http://$ROKU_IP/$p"
