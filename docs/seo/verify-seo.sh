#!/usr/bin/env bash
# Usage: BASE=http://localhost:4000 PRODUCT=/hy/shop/<category>/<product> bash docs/seo/verify-seo.sh
BASE="${BASE:-http://localhost:4000}"
# Corporate pages (hy + en) + shop pages
PAGES=(/hy /en /hy/about /en/about /hy/services /en/services /hy/portfolio /en/portfolio /hy/contact /en/contact /hy/shop /en/shop /ru/shop)
if [ -n "${PRODUCT:-}" ]; then PAGES+=("$PRODUCT"); fi
BOTS=(Googlebot bingbot GPTBot OAI-SearchBot ChatGPT-User ClaudeBot Claude-SearchBot Claude-User PerplexityBot)
fail=0
ok()    { echo "ok    $*"; }
bad()   { echo "FAIL  $*"; fail=1; }
count() { grep -o "$1" <<<"$2" | wc -l | tr -d ' '; }

for p in "${PAGES[@]}"; do
  for bot in "${BOTS[@]}"; do
    out=$(curl -s -A "Mozilla/5.0 (compatible; $bot)" -w $'\n%{http_code}' "$BASE$p")
    code=${out##*$'\n'}
    body=${out%$'\n'*}
    h1=$(count '<h1' "$body"); canon=$(count 'rel="canonical"' "$body"); ld=$(count 'application/ld+json' "$body")
    msg="$p as $bot: status=$code h1=$h1 canonical=$canon jsonld=$ld"
    if [ "$code" = 200 ] && [ "$h1" -eq 1 ] && [ "$canon" -eq 1 ] && [ "$ld" -ge 1 ]; then ok "$msg"; else bad "$msg"; fi
  done
  body=$(curl -s "$BASE$p")
  if grep -qE '(hreflang|lang)="am"' <<<"$body"; then bad "$p uses the code am"; else ok "$p language codes"; fi
  if grep -q 'object Object' <<<"$body"; then bad "$p contains [object Object]"; else ok "$p links"; fi
  echo "      $(grep -o '<title>[^<]*</title>' <<<"$body" | head -1)  hreflang links: $(count 'hreflang="' "$body")"
done

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/hy/this-page-does-not-exist")
if [ "$code" = 404 ]; then ok "unknown page -> 404"; else bad "unknown page -> $code, expected 404"; fi
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/hy/shop/x/this-product-does-not-exist")
if [ "$code" = 404 ]; then ok "unknown product -> 404"; else bad "unknown product -> $code, expected 404"; fi
# / renders the shop / corporate split landing page (no redirect)
out=$(curl -s -w $'\n%{http_code}' "$BASE/")
code=${out##*$'\n'}
if [ "$code" = 200 ] && grep -q '<app-landing' <<<"$out"; then ok "/ -> 200 (landing page)"; else bad "/ -> $code, expected 200 with the landing page"; fi
# Legacy unprefixed corporate paths redirect to /hy/
for oldpath in /about /services /portfolio /contact; do
  read -r ocode oloc < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE$oldpath")
  if [ "$ocode" = 301 ] && [[ "$oloc" == */hy${oldpath}* ]]; then
    ok "$oldpath -> 301 /hy$oldpath"
  else
    bad "$oldpath -> $ocode $oloc, expected 301 to /hy$oldpath"
  fi
done
# /am/shop → /hy/shop 301
read -r amcode amloc < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE/am/shop")
if [ "$amcode" = 301 ] && [[ "$amloc" == */hy/shop ]]; then ok "/am/shop -> 301 /hy/shop"; else bad "/am/shop -> $amcode $amloc, expected 301 to /hy/shop"; fi
if [ -n "${PRODUCT:-}" ]; then
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$PRODUCT")
  if [ "$code" = 200 ]; then ok "product answers 200 without a redirect"; else bad "product -> $code, expected 200"; fi
fi
robots=$(curl -s "$BASE/robots.txt")
if grep -q '^Sitemap: ' <<<"$robots"; then ok "robots.txt has a Sitemap line"; else bad "robots.txt has no Sitemap line"; fi
if grep -qE '^Disallow: /[[:space:]]*$' <<<"$robots"; then bad "robots.txt blocks the whole site"; else ok "robots.txt does not block the site"; fi
if grep -qi 'ai-train' <<<"$robots"; then bad "robots.txt has an AI-training signal"; else ok "no AI-training signal"; fi
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/sitemap.xml")
if [ "$code" = 200 ]; then ok "sitemap.xml -> 200"; else bad "sitemap.xml -> $code"; fi
exit $fail
