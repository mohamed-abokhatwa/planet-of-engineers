# Growth kit: Planet of Engineers 1.3

Store links (use these everywhere):
- Google Play: https://play.google.com/store/apps/details?id=com.abokhatwa.planetofengineers
- App page (both stores): https://abokhatwa.com/planet-of-engineers/

The plan in one line: show one useful thing per post (a PDF report, a mock exam, a graph), in the places engineers
already talk, every week for 8 weeks. Measure with the usage counts (bottom of this file).

---

## 1. Ready-to-post messages

### LinkedIn, English (launch of 1.3)
> I built a free app for engineers, and version 1.3 is out today.
>
> Two things I kept needing on site myself:
> 1. Turn a quick calculation into a clean PDF report (inputs, results, project, my name) to send to the consultant.
> 2. Practise for licensing exams on my phone, timed, with my weak topics shown.
>
> Planet of Engineers does both, plus 59 offline tools (beams, pumps, cables, ducts, HVAC, concrete…) with
> interactive graphs. English and Arabic. No ads, no sign-up.
>
> Android and iPhone: https://abokhatwa.com/planet-of-engineers/
> I read every piece of feedback. Which calculator should I add next?

### LinkedIn, Arabic
> طوّرت تطبيقًا مجانيًا للمهندسين، وصدر اليوم الإصدار 1.3.
>
> شيئان كنت أحتاجهما في الموقع:
> 1. تحويل أي حساب سريع إلى تقرير PDF مرتب (المدخلات والنتائج والمشروع واسمي) لإرساله للاستشاري.
> 2. التحضير لاختبارات مزاولة المهنة من الجوال، باختبارات بوقت، مع معرفة نقاط ضعفي.
>
> «كوكب المهندسين» يقدم الاثنين، ومعهما 59 أداة تعمل بدون إنترنت (كمرات، مضخات، كابلات، مجاري هواء، تكييف، خرسانة…)
> برسوم بيانية تفاعلية. بالعربية والإنجليزية، بدون إعلانات وبدون تسجيل.
>
> أندرويد وآيفون: https://abokhatwa.com/planet-of-engineers/
> أقرأ كل ملاحظة. ما الحاسبة التي تريد أن أضيفها؟

### WhatsApp / Telegram groups (short)
> مهندسين 👷 تطبيق مجاني فيه 59 أداة هندسية تشتغل بدون نت، ويطلع لك تقرير PDF جاهز للاستشاري، وفيه اختبارات تجريبية لمزاولة المهنة.
> https://abokhatwa.com/planet-of-engineers/

> Engineers 👷 free app: 59 offline engineering tools, one-tap PDF calculation reports, and timed mock exams for licensing exams.
> https://abokhatwa.com/planet-of-engineers/

Post in a group only where the rules allow app links; answer questions in the group first and share the link when it helps.

---

## 2. Short videos (TikTok, Reels, YouTube Shorts, LinkedIn video)
Screen recording of the phone, 20–30 s, one idea each, captions on screen (most people watch muted).

| # | Hook (first 2 s) | What to show | End card |
|---|---|---|---|
| 1 | "Beam check in 15 seconds" | Beam tool → type span and load → graphs → PDF report → WhatsApp | "Free · link in bio" |
| 2 | "Is your pump in the right place on its curve?" | Pump curve tool, drag across the graph to the operating point | same |
| 3 | "Can you pass this engineering exam question?" | One mock exam question, pause 3 s, show the answer and explanation | "40 more in the app" |
| 4 | "Voltage drop: the mistake everyone makes" | Voltage drop tool, double the length, the drop doubles | same |
| 5 | "Send a calculation the professional way" | Make the PDF, show it full screen | same |

Arabic versions of the same five. Post two a week.

---

## 3. Where engineers already are
- LinkedIn: your own profile first (one post a week), then engineering groups.
- University engineering clubs: offer students the exam prep; ask one student per university to share it with their year
  (Campus is built for this).
- Engineering WhatsApp and Telegram groups you are already in.
- Reddit (r/EngineeringStudents, r/civilengineering, r/AskEngineers): answer questions properly; mention the app only
  when it answers the question and the subreddit allows it.
- Facebook engineering groups (strong in the Arab world).

---

## 4. Talk to 10 engineers (15 minutes each)
Pick a mix: 3 students, 4 site engineers, 3 design engineers. Watch them use the app; don't explain.

1. "Open the app and do something useful for your work today." (watch where they tap, where they hesitate)
2. "What did you expect to find that wasn't there?"
3. "Which calculation do you do most often? Where do you do it now (Excel, phone calculator, a website)?"
4. Show the PDF report: "Would you send this to a consultant? What is missing?"
5. Students: "Which exam are you preparing for? Which subjects worry you most?"
6. "What would make you open this app every week?"
7. "Who else should have this? Would you send it to them now?" (the honest test)

Write down exact words, not your interpretation. Three people saying the same thing = act on it.

---

## 5. Reading the numbers (Supabase SQL editor)
Daily active devices:
```sql
select day, sum(n) as devices from usage_daily where event = 'open' group by day order by day desc limit 30;
```
Most used tools (last 30 days):
```sql
select key as tool, sum(n) as opens from usage_daily
where event = 'tool' and day > current_date - 30 group by key order by opens desc limit 20;
```
PDF reports, shares and exams per week:
```sql
select date_trunc('week', day)::date as week, event, sum(n)
from usage_daily where event in ('pdf', 'share', 'exam_start', 'exam_done') group by 1, 2 order by 1 desc, 2;
```
Screens people reach (where they stop):
```sql
select key as screen, sum(n) from usage_daily where event = 'screen' and day > current_date - 30 group by key order by 2 desc;
```
Watch: exam_done / exam_start (do people finish exams?), pdf per tool (which tools deserve more work), and open per day
(are people coming back?).
