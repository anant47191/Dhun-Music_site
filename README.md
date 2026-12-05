# Melody Stream – apna music streaming app

## Kaise chalaye
1. `start.bat` pe double-click karo.
2. Server start hoga aur website **Brave** me khud khul jayegi (`http://localhost:5000`).
3. Jab tak gaane sun rahe ho, black window (server) **band mat karna**.

Zaroori: Python 3 aur Node.js installed hone chahiye (dono already hain). `start.bat` har baar `yt-dlp` ko update kar deta hai — YouTube kuch badalta hai to update se theek ho jata hai.

## Online link (phone / doosre device se)
Vercel jaise hosting pe ye app **nahi chalega**: YouTube cloud servers ko block karta hai, aur wahan lamba audio stream chal nahi sakta.
Iski jagah `start-public.bat` chalao. Server aapke PC pe chalega aur Cloudflare ek free link dega (`https://xxxx.trycloudflare.com`).
Ye link har baar naya banta hai, aur tabhi tak chalta hai jab tak PC on hai aur dono windows khuli hain.

## Pipeline (gaana kaise chalta hai)
```
Website (Brave)  ->  server.py (Flask)  ->  yt-dlp  ->  YouTube
```
- Search YouTube pe hota hai, results gaane ke card ki tarah dikhte hain.
- Server sirf **audio stream** (m4a, ~128 kbps) nikal ke website ko bhejta hai. Video kabhi load nahi hota.
- YouTube ka player use hi nahi hota, isliye **koi ad nahi** aata.

## Files
| File | Kaam |
|---|---|
| `server.py` | Backend: search, audio stream, download, similar songs, lyrics, cover art |
| `static/index.html` | Page ka structure |
| `static/style.css` | Design |
| `static/app.js` | Player aur saare features |
| `start.bat` | Ek click me sab start |

Aapka data (liked songs, playlists, history) browser me save hota hai (localStorage).
