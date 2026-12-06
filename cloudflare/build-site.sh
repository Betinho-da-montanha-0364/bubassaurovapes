#!/usr/bin/env bash
set -euo pipefail
mkdir -p ../outputs
for part in ../pages-site-01.zip ../pages-site-02.zip ../pages-site-03.zip ../pages-site-atualizacao.zip; do
  unzip -oq "$part" -d ../outputs
done
cp ../pages-overlay/index.html ../pages-overlay/gestao.js ../outputs/
node prepare.mjs
