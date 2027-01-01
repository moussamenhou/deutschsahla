import json
def Q(teil,q,opts,a,why='',stmt=''):
    d={"teil":teil,"q":q,"opts":opts,"a":a,"why":why}
    if stmt: d["stmt"]=stmt
    return d
def LQ(teil,q,say,opts,a,why='',stmt=''):
    d={"teil":teil,"q":q,"say":say,"opts":opts,"a":a,"why":why}
    if stmt: d["stmt"]=stmt
    return d
def RQ(teil,q,opts,a,why='',text=''):
    d={"teil":teil,"q":q,"opts":opts,"a":a,"why":why}
    if text: d["text"]=text
    return d
RF=["صحيح","غلط"]

A1_H=[
 LQ(1,"من أي رصيف كيمشي الطرين؟","Der Zug nach Bonn fährt heute von Gleis sieben.",["7","17","3"],0,"Gleis sieben = الرصيف 7."),
 LQ(1,"إيمتى كتسد البقّالة؟","Die Bäckerei schließt heute um achtzehn Uhr.",["18:00","8:00","20:00"],0,"achtzehn = 18."),
 LQ(1,"إيمتى الموعد؟","Bitte kommen Sie am Montag um neun Uhr.",["الاثنين 9:00","الاثنين 19:00","الأحد 9:00"],0,"Montag = الاثنين، neun = 9."),
 LQ(1,"إيمتى الحمام مسدود؟","Das Schwimmbad ist am Mittwoch geschlossen.",["الأربعاء","الاثنين","الجمعة"],0,"Mittwoch = الأربعاء."),
 LQ(1,"إيمتى كتبدا الدورة؟","Der Kurs beginnt am dritten Oktober.",["3 أكتوبر","30 أكتوبر","13 أكتوبر"],0,"dritten = 3."),
 LQ(2,"شنو بغى الراجل؟","Ich hätte gern ein Wasser, bitte.",["ما","قهوة","أتاي"],0,"Wasser = ما."),
 LQ(2,"إيمتى الموعد؟","Der Termin ist am Donnerstag um zehn Uhr.",["الخميس 10:00","الثلاثاء 10:00","الخميس 12:00"],0,"Donnerstag = الخميس."),
 LQ(2,"فين كيمشي؟","Ich fahre mit dem Bus zum Bahnhof.",["لمحطة القطار","للمدرسة","للمطعم"],0,"Bahnhof = محطة القطار."),
 LQ(2,"شحال الثمن؟","Das kostet neunzehn Euro fünfzig.",["19,50","90,50","19,05"],0,"neunzehn = 19."),
 LQ(2,"شنو كيوجعو؟","Mir tut der Kopf weh.",["الراس","الكرش","الرجل"],0,"der Kopf = الراس."),
 LQ(3,"من أي رصيف يمشي قطار هامبورغ؟","Willkommen bei der Auskunft der Bahn. Der Zug nach Hamburg fährt heute von Gleis neun.",["الرصيف 9", "الرصيف 19", "الرصيف 4"],0,"«Gleis neun» يعني الرصيف 9، و«neunzehn» كتكون 19."),
 LQ(3,"أي نهار العيادة مسدودة؟","Guten Tag, hier ist die Praxis Doktor Weber. Am Freitag ist die Praxis geschlossen. Bitte rufen Sie am Montag wieder an.",["الاثنين", "الجمعة", "الأحد"],1,"«am Freitag geschlossen» يعني مسدودة نهار الجمعة، والاثنين هو نهار الاتصال."),
 LQ(3,"متى يغلق المحل اليوم؟","Guten Tag, hier ist die Bäckerei Sonne. Unser Geschäft schließt heute schon um achtzehn Uhr.",["18:00", "8:00", "20:00"],0,"«achtzehn Uhr» يعني 18:00، ماشي 8:00."),
 LQ(3,"شنو رقم الغرفة؟","Guten Abend, hier ist das Hotel Adler. Ihr Zimmer ist Nummer dreihundertfünfzig. Der Schlüssel liegt an der Rezeption.",["رقم 350", "رقم 315", "رقم 530"],0,"«dreihundertfünfzig» يعني 350."),
 LQ(3,"أي نهارين فيه الكورس؟","Guten Tag, hier ist die Sprachschule Mitte. Der Kurs ist am Dienstag und am Donnerstag.",["الثلاثاء والخميس", "الثلاثاء والأربعاء", "الاثنين والخميس"],0,"«Dienstag und Donnerstag» يعني الثلاثاء والخميس."),
]
A1_L=[
 RQ(1,"واش الجملة صحيحة؟",RF,0,"النص كيقول بلي كتسكن ففيينا.",text="Ich heiße Laura und wohne in Wien.\n(الجملة: Laura wohnt in Wien.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,0,"النص كيقول نهار الاثنين.",text="Der Kurs beginnt am Montag um 9 Uhr.\n(الجملة: Der Kurs beginnt am Montag.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,1,"النص كيقول جوج بيوت، ماشي ثلاثة.",text="Die Wohnung hat zwei Zimmer und eine Küche.\n(الجملة: Die Wohnung hat drei Zimmer.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,0,"von acht bis vier = حتى 16:00.",text="Ich arbeite von acht bis vier.\n(الجملة: Ich arbeite bis 16 Uhr.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,1,"النص كيقول الصيدلية مسدودة.",text="Heute ist die Apotheke geschlossen.\n(الجملة: Die Apotheke ist heute offen.)"),
 RQ(2,"فين كتخلص؟",["فالكاشير","فالباب","فالمكتب"],0,"die Kasse = الكاشير.",text="Zahlen Sie bitte an der Kasse."),
 RQ(2,"شنو خاصك تجيب؟",["الباسبور","التذكرة","الكتاب"],0,"der Pass = الباسبور.",text="Bitte bringen Sie Ihren Pass mit."),
 RQ(2,"إيمتى محلول؟",["من الاثنين للجمعة","السبت والأحد","غير الاثنين"],0,"Montag bis Freitag = من الاثنين للجمعة.",text="Geöffnet: Montag bis Freitag, 9 bis 18 Uhr."),
 RQ(2,"شنو ممنوع؟",["التدخين","الماكلة","التصوير"],0,"rauchen = يدخن.",text="Rauchen verboten!"),
 RQ(2,"شحال من مرة فالأسبوع؟",["2 مرات","12 مرة","مرة وحدة"],0,"zweimal = جوج مرات.",text="Kurs A1: zwölf Wochen, zweimal pro Woche."),
 RQ(3,"شنو عندو خوه؟",["جوج دراري","جوج خوت","جوج شقق"],0,"Kinder = دراري.",text="Mein Bruder ist verheiratet und hat zwei Kinder."),
 RQ(3,"شنو وقع؟",["تأخير 20 دقيقة","الطرين سالا","خرج بكري"],0,"Verspätung = تأخير.",text="Der Zug hat zwanzig Minuten Verspätung."),
 RQ(3,"شنو بغى؟",["موعد نهار الثلاثاء","موعد نهار الاثنين","تذكرة"],0,"Dienstag = الثلاثاء.",text="Ich möchte einen Termin am Dienstag."),
 RQ(3,"فين غادي يتلاقاو؟",["قدام السينما","فالسينما","فالمطعم"],0,"vor dem Kino = قدام السينما.",text="Wir treffen uns um sieben vor dem Kino."),
 RQ(3,"شحال الكراء؟",["600 يورو","650 يورو","60 يورو"],0,"sechshundert = 600.",text="Die Miete ist sechshundert Euro warm."),
]
A1_W=[
 {"id":"a1-w1","teil":1,"title":"الجزء 1: استمارة","points":5,
  "prompt":"عمّر الاستمارة بمعطياتك: الاسم، السن، البلاد، اللغة، ورقم الهاتف. (5 أسطر)",
  "model":"Name: Youssef El Amrani\nAlter: 24 Jahre\nLand: Marokko\nSprache: Arabisch, Französisch, ein bisschen Deutsch\nTelefon: 0176 45 89 12",
  "redemittel":["Name: …","Alter: … Jahre","Land: …","Sprache: …","Telefon: …"]},
 {"id":"a1-w2","teil":2,"title":"الجزء 2: رسالة قصيرة","points":10,
  "prompt":"كتب رسالة قصيرة لصاحبك توماس: ما تقدرش تجي نهار السبت، قول ليه علاش، واقترح نهار آخر. (3-4 جمل)",
  "model":"Lieber Thomas,\nleider kann ich am Samstag nicht kommen. Ich muss am Samstag arbeiten. Können wir uns am Sonntag treffen?\nViele Grüße\nYoussef",
  "redemittel":["Liebe/Lieber …","leider kann ich nicht …","Ich muss …","Können wir …?","Viele Grüße"]},
]
A1_S=[
 {"id":"a1-s1","teil":1,"title":"الجزء 1: عرّف على راسك","points":5,"prompt":"سميتك، عمرك، منين نتا، فين كتسكن، وشنو كتخدم. (5 جمل)","model":"Ich heiße Youssef El Amrani. Ich bin 24 Jahre alt. Ich komme aus Marokko und wohne in Köln. Ich arbeite als Lagerhelfer. Ich lerne Deutsch."},
 {"id":"a1-s2","teil":2,"title":"الجزء 2: سول على معلومات","points":5,"prompt":"سول صاحبك 4 أسئلة: الاسم، السكن، اللغة، والمواعيد.","model":"Wie heißt du? Wo wohnst du? Welche Sprachen sprichst du? Wann hast du Zeit?"},
 {"id":"a1-s3","teil":3,"title":"الجزء 3: طلبات","points":5,"prompt":"طلب 3 حوايج بأدب: تحل التاقة، تعاود الجملة، وتعطيك الستيلو.","model":"Könnten Sie bitte das Fenster öffnen? Können Sie das bitte wiederholen? Könnten Sie mir einen Stift geben?"},
]
A1={"id":"telc-a1","level":"a1","format":"a1","title":"نموذج امتحان telc A1","sub":"Start Deutsch 1 · بنية الامتحان الرسمية",
 "desc":"بنية telc A1 الحقيقية: Hören 3 أجزاء (15 سؤال)، Lesen 3 أجزاء (15 سؤال)، Schreiben جزئين، Sprechen 3 أجزاء. 60 نقطة، والنجاح من 36.",
 "duration":75,"total":60,"pass":36,"items":30,
 "parts":[
  {"id":"hoeren","name":"Hören","type":"listen","minutes":20,"points":15,"intro":"3 أجزاء · 15 سؤال · كتسمع كل جملة جوج مرات","questions":A1_H},
  {"id":"lesen","name":"Lesen","type":"mcq","minutes":25,"points":15,"intro":"3 أجزاء · 15 سؤال","questions":A1_L},
  {"id":"schreiben","name":"Schreiben","type":"write","minutes":20,"points":15,"intro":"جزئين: استمارة + رسالة قصيرة","tasks":A1_W},
  {"id":"sprechen","name":"Sprechen","type":"speak","minutes":15,"points":15,"intro":"3 أجزاء · مع زميل ولا مع الأستاذ","tasks":A1_S}]}

A2_H=[
 LQ(1,"شنو خاصك تدير؟","Bitte rufen Sie mich morgen zwischen neun und elf Uhr zurück.",["تعيط ليه غدا الصباح","تعيط ليه اليوم","تمشي عندو"],0,"zurückrufen = يعاود يعيط."),
 LQ(1,"فين الموعد؟","Der Termin ist im Bürgeramt, Zimmer zweihundertvier, zweiter Stock.",["الإدارة، بيت 204","المستشفى، بيت 204","المدرسة، الطابق 2"],0,"Bürgeramt = إدارة المواطن."),
 LQ(1,"شنو المشكل؟","Die Heizung funktioniert nicht. Können Sie einen Techniker schicken?",["الشوفاج ما كيخدمش","التاقة مهرسة","الباب محلول"],0,"Heizung = شوفاج."),
 LQ(1,"شحال من شخص؟","Die Führung ist für maximal zwölf Personen.",["12","20","2"],0,"zwölf = 12."),
 LQ(1,"إيمتى كتسالي الخدمة؟","Meine Arbeitszeit ist von acht bis sechzehn Uhr dreißig.",["16:30","18:30","8:30"],0,"sechzehn Uhr dreißig = 16:30."),
 LQ(2,"شنو كيقترح؟","Wir könnten den Termin auf Montag verschieben.",["يأجلو الموعد للاثنين","يلغيو الموعد","يبدلو البلاصة"],0,"verschieben = يأجل."),
 LQ(2,"شنو خاصك تجيب؟","Bringen Sie bitte Ihre Versichertenkarte mit.",["كارت التأمين","الباسبور","الوصفة"],0,"Versichertenkarte = كارت التأمين."),
 LQ(2,"شحال الكراء؟","Die Miete kostet siebenhundertzwanzig Euro warm.",["720","270","702"],0,"siebenhundertzwanzig = 720."),
 LQ(2,"علاش ما كيقدرش يجي؟","Ich kann am Freitag nicht kommen, ich habe einen Arzttermin.",["عندو موعد عند الطبيب","عندو خدمة","مسافر"],0,"Arzttermin = موعد طبيب."),
 LQ(2,"شنو كيبغي يفتح؟","Könnten Sie bitte das Fenster öffnen? Es ist warm hier.",["التاقة","الباب","الضو"],0,"das Fenster = التاقة."),
 LQ(3,"أين تجد هذا الشخص؟","Frau Baumann, die Leiterin Export? Die finden Sie gleich gegenüber dem Chefbüro, die Tür mit dem grünen Schild.",["a", "b", "c", "d", "e", "f", "g", "h", "i"],1,"b — „gegenüber dem Chefbüro“ يعني قبالة مكتب الرئيس، والباب فيه لوحة خضرا."),
 LQ(3,"أين تجد هذا الشخص؟","Der Sohn vom Chef ist heute im Schreibbüro, er tippt dort die Adressen für die Einladungen.",["a", "b", "c", "d", "e", "f", "g", "h", "i"],8,"i — „im Schreibbüro“ يعني فمكتب الكتابة، وهو كيكتب العناوين."),
 LQ(3,"أين تجد هذا الشخص؟","Unser Hausarbeiter Herr Kolb ist in der Werkstatt, er repariert gerade ein Regal.",["a", "b", "c", "d", "e", "f", "g", "h", "i"],5,"f — „in der Werkstatt“ يعني فالورشة، وهو كيصلح رف."),
 LQ(3,"أين تجد هذا الشخص؟","Die Praktikantin steht im Kopierraum und kopiert die Unterlagen für die Sitzung.",["a", "b", "c", "d", "e", "f", "g", "h", "i"],4,"e — „im Kopierraum“ يعني فبلاصة التصوير، وهي كتصور الوراق."),
 LQ(3,"أين تجد هذا الشخص؟","Die Sekretärin ist am Empfang, sie erwartet Besuch von der Firma Weber.",["a", "b", "c", "d", "e", "f", "g", "h", "i"],2,"c — „am Empfang“ يعني فالاستقبال، وهي كتسنى ناس من شركة Weber."),
]
A2_L=[
 RQ(1,"واش الجملة صحيحة؟",RF,0,"اللي كتبت هي اللي مريضة.",text="Sehr geehrte Frau Weber, leider muss ich unseren Termin am Donnerstag absagen. Ich bin krank.\n(الجملة: Frau Weber ist krank.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,1,"النص كيقول من فاتح مارس.",text="Die Wohnung ist ab 1. März frei. Die Miete beträgt 720 Euro warm.\n(الجملة: Die Wohnung ist ab Mai frei.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,0,"النص كيقول نفس الشي.",text="Bitte beachten Sie: Die Praxis ist am Freitag geschlossen.\n(الجملة: Die Praxis ist am Freitag geschlossen.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,0,"ausfallen = يتلغى.",text="Der Zug fällt heute aus. Bitte nutzen Sie den Bus.\n(الجملة: Der Zug fällt heute aus.)"),
 RQ(1,"واش الجملة صحيحة؟",RF,1,"النص كيقول ثلاثة شهور، ماشي شهر.",text="Die Kaution beträgt drei Monatsmieten.\n(الجملة: Die Kaution ist eine Monatsmiete.)"),
 RQ(2,"شنو توصل بالإيميل؟",["تأكيد التسجيل","الفاتورة","التذكرة"],0,"Bestätigung = تأكيد.",text="Ich habe mich für den Kurs angemeldet und die Bestätigung per E-Mail bekommen."),
 RQ(2,"شنو النصيحة؟",["يرتاح ويشرب بزاف","يخدم جوج أيام","ما يشربش"],0,"sich ausruhen = يرتاح.",text="Sie sollten sich zwei Tage ausruhen und viel trinken."),
 RQ(2,"شنو كيدير؟",["كيقدم على منصب","كيلغي منصب","كيشري منصب"],0,"sich bewerben um = يقدم على.",text="Ich bewerbe mich um die Stelle als Verkäufer."),
 RQ(2,"شنو خاصك تدير بالپاكي؟",["تمشي تاخدو من الفرع","تتسنى فالحم","تعيط للشرطة"],0,"abholen = ياخد من البلاصة.",text="Das Paket konnte nicht zugestellt werden. Bitte holen Sie es in der Filiale ab."),
 RQ(2,"شنو خاص فهاد المنصب؟",["تجربة ورخصة","شهادة جامعية","إنجليزية فقط"],0,"Führerschein = رخصة السياقة.",text="Wir suchen eine Person mit Erfahrung im Lager und Führerschein."),
 RQ(3,"شنو بغى فالمكتوب؟",["يأجل الموعد للخميس 14:00","يلغي الموعد","موعد نهار الثلاثاء"],0,"verschieben + Donnerstag um 14 Uhr.",text="Sehr geehrte Frau Klein, ich möchte meinen Termin am Dienstag verschieben. Ich muss an diesem Tag arbeiten. Passt Ihnen Donnerstag um 14 Uhr?"),
 RQ(3,"شنو ممنوع؟",["التدخين فالعمارة","الماكلة فالحوش","الجلوس فالحوش"],0,"nicht erlaubt = ممنوع.",text="Im ganzen Gebäude ist das Rauchen nicht erlaubt. Bitte benutzen Sie den Hof."),
 RQ(3,"إيمتى آخر أجل للتسجيل؟",["15 شتنبر","15 أكتوبر","5 شتنبر"],0,"bis zum 15. September.",text="Die Anmeldung ist nur bis zum 15. September möglich."),
 RQ(3,"شنو كيعطي المتحف؟",["الدخول مجاني فأول أحد","الدخول مجاني كل نهار","مجاني للأطفال"],0,"kostenlos = مجاني.",text="Das Museum ist am ersten Sonntag im Monat kostenlos."),
 RQ(3,"كيفاش تقدر تخلص؟",["أونلاين ولا فالشباك","غير أونلاين","غير فالشباك"],0,"entweder … oder.",text="Sie können die Rechnung online oder am Schalter bezahlen."),
]
A2_W=[
 {"id":"a2-w1","teil":1,"title":"الجزء 1: رسالة رسمية","points":7,
  "prompt":"كتب رسالة رسمية للمالك: الشوفاج ما كيخدمش من ثلاثة أيام، وطلب منو يجيب تقني. (4-5 جمل)",
  "model":"Sehr geehrter Herr Weber,\nleider funktioniert die Heizung in meiner Wohnung seit drei Tagen nicht. Es ist sehr kalt. Könnten Sie bitte einen Techniker schicken?\nMit freundlichen Grüßen\nYoussef El Amrani",
  "redemittel":["Sehr geehrte/r …","leider …","seit drei Tagen","Könnten Sie bitte …?","Mit freundlichen Grüßen"]},
 {"id":"a2-w2","teil":2,"title":"الجزء 2: اعتذار وتأجيل","points":8,
  "prompt":"كتب للمكتب: ما تقدرش تجي للموعد نهار الخميس، وطلب موعد جديد.",
  "model":"Guten Tag,\nleider kann ich meinen Termin am Donnerstag nicht wahrnehmen, weil ich arbeiten muss. Könnten Sie mir einen neuen Termin geben? Am Montag habe ich Zeit.\nMit freundlichen Grüßen\nYoussef El Amrani",
  "redemittel":["leider kann ich … nicht wahrnehmen","weil …","Könnten Sie …?","Mit freundlichen Grüßen"]},
]
A2_S=[
 {"id":"a2-s1","teil":1,"title":"الجزء 1: عرّف على راسك","points":5,"prompt":"حكي على الخدمة ديالك، علاش جيت لألمانيا، وشنو كتدير فالوقت الحر.","model":"Ich arbeite als Lagerhelfer bei einer Firma in Köln. Ich bin nach Deutschland gekommen, weil ich hier eine Ausbildung machen möchte. In meiner Freizeit lerne ich Deutsch und treffe Freunde."},
 {"id":"a2-s2","teil":2,"title":"الجزء 2: حوار مع صاحبك","points":5,"prompt":"اقترح على صاحبك نخرجو نهاية الأسبوع، واتفقو على الوقت والبلاصة.","model":"Hast du am Samstag Zeit? Wir könnten ins Kino gehen. Der Film beginnt um acht. Treffen wir uns um sieben vor dem Kino?"},
 {"id":"a2-s3","teil":3,"title":"الجزء 3: حل مشكل","points":5,"prompt":"شريت حاجة وما كتخدمش. عاود للمحل وطلب تبديل.","model":"Guten Tag, ich habe dieses Gerät letzte Woche gekauft, aber es funktioniert nicht. Hier ist die Quittung. Könnten Sie es umtauschen?"},
]
A2={"id":"telc-a2","level":"a2","format":"a2","title":"نموذج امتحان telc A2","sub":"Start Deutsch 2 · بنية الامتحان الرسمية",
 "desc":"بنية telc A2 الحقيقية: Hören 3 أجزاء (15 سؤال)، Lesen 3 أجزاء (15 سؤال)، Schreiben جزئين، Sprechen 3 أجزاء. 60 نقطة، والنجاح من 36.",
 "duration":80,"total":60,"pass":36,"items":30,
 "parts":[
  {"id":"hoeren","name":"Hören","type":"listen","minutes":20,"points":15,"intro":"3 أجزاء · 15 سؤال","questions":A2_H},
  {"id":"lesen","name":"Lesen","type":"mcq","minutes":30,"points":15,"intro":"3 أجزاء · 15 سؤال","questions":A2_L},
  {"id":"schreiben","name":"Schreiben","type":"write","minutes":20,"points":15,"intro":"جزئين: رسالة رسمية + اعتذار","tasks":A2_W},
  {"id":"sprechen","name":"Sprechen","type":"speak","minutes":15,"points":15,"intro":"3 أجزاء · مع زميل","tasks":A2_S}]}

TEILE={'hoeren':{1:'kurze Ansagen',2:'kurze Gespräche',3:'Ansagen am Telefon'},
       'lesen':{1:'kurze Texte',2:'Anzeigen und Schilder',3:'kurze Mitteilungen'}}
for _e in (A1,A2):
    for _p in _e['parts']:
        _p['teile']=len(set(q.get('teil',1) for q in _p.get('questions',[]))) or len(_p.get('tasks',[])) or 1
        for _q in _p.get('questions',[]):
            _t=_q.get('teil',1)
            _tt=TEILE.get(_p['id'],{}).get(_t)
            if _tt: _q['teilTitle']=_tt
try:
    old=json.load(open('data/exams.json'))
    others=[e for e in old['exams'] if e['id'] not in ('telc-a1','telc-a2')]
except Exception:
    others=[]
out={"exams":[A1,A2]+others,
     "notice":"النماذج ديالنا مبنية على بنية امتحانات telc الرسمية (الأجزاء، عدد الأسئلة، الوقت، والنقط)، ولكنها ماشي امتحانات telc وماشي مواد ديال telc. كل الأسئلة مكتوبة عندنا. النقط كتحسب على الأجزاء الموضوعية (Hören و Lesen)، والكتابة والمحادثة كتقارنهم بنموذج جواب."}
json.dump(out,open('data/exams.json','w'),ensure_ascii=False,indent=1)
print('a1',sum(len(p.get('questions',[])) for p in A1['parts']),'a2',sum(len(p.get('questions',[])) for p in A2['parts']))
