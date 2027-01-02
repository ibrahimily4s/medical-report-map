#!/bin/sh
# Puts the working copy into preview/ so it can be tried without touching the live page.
set -e; V=$(date +%s); rm -rf preview; mkdir preview
cp -r index.html *.js app.webmanifest art anatomy organs ocr preview/; echo $V > preview/version.txt
cd preview; sed -i "s#1798895886#$V#g; s#'vendor/#'../vendor/#g; s#\"vendor/#\"../vendor/#g; s#<meta charset=\"utf-8\">#<meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\">#" index.html; sed -i "s#'vendor/#'../vendor/#g" *.js
sed -i "s#b1798895699#b$V#g" anatomy/index.html anatomy/app.js anatomy/viewer.js anatomy/micro.js
sed -i "s#\.\./vendor/#../../vendor/#g" ocr/*.js
