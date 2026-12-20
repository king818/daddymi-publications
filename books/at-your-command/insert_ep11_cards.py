#!/usr/bin/env python3
"""Insert EP11 epcards into daddymi-publications book + share pages (EP05/EP08/EP09 pattern).
Run on the mini inside ~/Projects/daddymi-publications. Idempotent.
Worker 1011 (2026-12-20): CARDS = EP11 titles/durations/videoIds, anchor = EP10 videoIds,
posters poster-ep11-{lang}.jpg, assets ep11-{lang}.mp4."""
import os, sys

REPO = os.path.expanduser("~/Projects/daddymi-publications")
BASE = os.path.join(REPO, "books/at-your-command")
GZ = "https://daddymi-media-1542185912.cos.ap-guangzhou.myqcloud.com/at-your-command"
SV = "https://daddymi-stage-1542185912.cos.accelerate.myqcloud.com/at-your-command"

CARDS = {
    "zh": dict(
        title="太初有道：愿望必须与意识结合", meta="本集讲第 11 点",
        length="时长 10:48",
        hint="本集有两个播放器，内容完全一样：在中国大陆，请播放上方视频（YouTube 在大陆无法打开）；在中国以外，上方视频和下方 YouTube 都可以，任选一个就好。",
        above="上方 · 本站视频", below="下方 · YouTube",
        asset="zh", vid="u5M5roGqtyA", anchor="YkYuxOL0xF4"),
    "tc": dict(
        title="太初有道：願望必須與意識結合", meta="本集講第 11 點",
        length="時長 10:48",
        hint="本集有兩個播放器，內容完全一樣：在中國大陸，請播放上方影片（YouTube 在大陸無法打開）；在中國以外，上方影片和下方 YouTube 都可以，任選一個就好。",
        above="上方 · 本站影片", below="下方 · YouTube",
        asset="zh", vid="u5M5roGqtyA", anchor="YkYuxOL0xF4"),
    "en": dict(
        title="In the Beginning Was the Word: Desire Must Unite with Consciousness",
        meta="This episode covers point 11", length="Length 7:11",
        hint="This episode has two players with the exact same video. In mainland China, please play the video above (YouTube can’t be reached there). Outside China, both work — the video above or YouTube below — just pick whichever you like.",
        above="Above · Watch on this site", below="Below · YouTube",
        asset="en", vid="Nu4G_fbJbr8", anchor="dX_AvF_QfHQ"),
    "ja": dict(
        title="初めに言があった：願いは意識と一つにならなければならない",
        meta="この回は第 11 の論点を扱います", length="長さ 14:00",
        hint="このエピソードには2つのプレーヤーがあります。内容はまったく同じです。中国大陸では上の動画を再生してください（YouTube は大陸では開けません）。中国以外では、上の動画でも下の YouTube でも、どちらでもご覧いただけます。",
        above="上 · このサイトの動画", below="下 · YouTube",
        asset="ja", vid="s-tTZgYrRn0", anchor="1lBNH03--aY"),
    "ko": dict(
        title="태초에 말씀이 계셨다: 소망은 의식과 결합해야 한다",
        meta="이 회는 11번째 논점을 다룹니다", length="길이 15:07",
        hint="이 에피소드에는 플레이어가 두 개 있습니다. 내용은 완전히 같습니다. 중국 본토에서는 위쪽 영상을 재생해 주세요(YouTube는 본토에서 열리지 않습니다). 중국 이외 지역에서는 위쪽 영상이나 아래 YouTube 중 어느 쪽이든 보실 수 있습니다.",
        above="위쪽 · 이 사이트 영상", below="아래쪽 · YouTube",
        asset="ko", vid="XoHCdslaxcI", anchor="pdxCAp2j3z4"),
    "hi": dict(
        title="आदि में वचन था: इच्छा का चेतना के साथ एक होना आवश्यक है",
        meta="यह एपिसोड बिंदु 11 पर है", length="अवधि 7:25",
        hint="इस एपिसोड में दो प्लेयर हैं — दोनों में बिल्कुल एक ही वीडियो है। मुख्यभूमि चीन में कृपया ऊपर वाला वीडियो चलाएँ (वहाँ YouTube नहीं खुलता)। चीन के बाहर ऊपर वाला वीडियो या नीचे वाला YouTube, कोई भी चलेगा — जो पसंद हो वही चुनें।",
        above="ऊपर · इस साइट का वीडियो", below="नीचे · YouTube",
        asset="hi", vid="zZL2N4xeKc4", anchor="wRYgUcjQL4o"),
}
def card_lines(c):
    a = c["asset"]
    line1 = (f'    <div class="epcard"><h3>EP11 · {c["title"]}</h3>'
             f'<p class="epmeta">{c["meta"]}</p><p class="epmeta">{c["length"]}</p>'
             f'<p class="ephint">{c["hint"]}</p><p class="eplabel">{c["above"]}</p>'
             f'<div class="videowrap"><video class="mvvideo" controls preload="metadata" playsinline '
             f'poster="/books/at-your-command/poster-ep11-{a}.jpg" '
             f'src="{GZ}/ep11-{a}.mp4" data-china="{GZ}/ep11-{a}.mp4" '
             f'data-overseas="{SV}/ep11-{a}.mp4" controlsList="nodownload" disablePictureInPicture></video></div>')
    line2 = (f'<p class="eplabel">{c["below"]}</p><div class="videowrap">'
             f'<iframe src="https://www.youtube.com/embed/{c["vid"]}" title="YouTube" loading="lazy" '
             f'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
             f'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen class="dm-yt"></iframe></div></div>')
    return [line1, line2]

def page_path(lang, share):
    parts = [BASE]
    if share:
        parts.append("share")
    if lang != "zh":
        parts.append(lang)
    parts.append("index.html")
    return os.path.join(*parts)

def main():
    langs = sys.argv[1:] or ["zh", "tc", "en", "ja", "ko", "hi"]
    for lang in langs:
        c = CARDS[lang]
        for share in (False, True):
            p = page_path(lang, share)
            if not os.path.exists(p):
                print(f"[{lang}] {'share' if share else 'book'} MISSING {p}"); continue
            text = open(p, encoding="utf-8").read()
            if c["vid"] in text and "ep11" in text:
                print(f"[{lang}] {'share' if share else 'book'} already has EP11"); continue
            lines = text.split("\n")
            anchor_idx = None
            for i, ln in enumerate(lines):
                if f'youtube.com/embed/{c["anchor"]}' in ln:
                    anchor_idx = i
            assert anchor_idx is not None, f"{p}: EP08 anchor not found"
            lines[anchor_idx + 1:anchor_idx + 1] = card_lines(c)
            open(p, "w", encoding="utf-8").write("\n".join(lines))
            print(f"[{lang}] {'share' if share else 'book'} EP11 card inserted -> {p}")

if __name__ == "__main__":
    main()
