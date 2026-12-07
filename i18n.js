/* Interface labels in Kannada and Hindi (beta), the same way LitFest and FilmFest Guide do it. English is the source text; this only swaps
   fixed labels (menus, tabs, headings, captions, calendar statuses), never event names, people's names, descriptions or other data.
   The translations are new and need review by native speakers: corrections are welcome through the project's GitHub issues.
   Choose a language on the home page or in About; the choice is kept in this browser. */
(function(){
var MON=/^((?:Jan|Febr)uary|March|April|May|June|July|August|(?:Septem|Octo|Novem|Decem)ber)( \d{4})?$/;
var D={
kn:{'Loading biennales, fairs and artists…':'ಬಿಯೆನಾಲೆಗಳು, ಕಲಾ ಮೇಳಗಳು ಮತ್ತು ಕಲಾವಿದರು ಲೋಡ್ ಆಗುತ್ತಿವೆ…','Search':'ಹುಡುಕಿ','Explore':'ಅನ್ವೇಷಿಸಿ','About':'ಬಗ್ಗೆ','All':'ಎಲ್ಲಾ','Close':'ಮುಚ್ಚಿ','Region':'ಪ್ರದೇಶ',
'Biennales, art fairs and the people behind them':'ಬಿಯೆನಾಲೆಗಳು, ಕಲಾ ಮೇಳಗಳು ಮತ್ತು ಅವುಗಳ ಹಿಂದಿನ ಜನರು','When the art world gathers, starting with India':'ಕಲಾಲೋಕ ಒಂದೆಡೆ ಸೇರುವಾಗ: ಭಾರತದಿಂದ ಆರಂಭ',
'art events held today':'ಈಗಲೂ ನಡೆಯುವ ಕಲಾ ಉತ್ಸವಗಳು','countries with an event':'ಕಲಾ ಉತ್ಸವ ನಡೆಯುವ ದೇಶಗಳು','biennales':'ಬಿಯೆನಾಲೆಗಳು','art fairs':'ಕಲಾ ಮೇಳಗಳು',
'Happening now':'ಈಗ ನಡೆಯುತ್ತಿದೆ','Full calendar ›':'ಪೂರ್ಣ ಕ್ಯಾಲೆಂಡರ್ ›','Next up':'ಮುಂದಿನವು','In the guide':'ಮಾರ್ಗದರ್ಶಿಯಲ್ಲಿ','Listed':'ಪಟ್ಟಿಯಲ್ಲಿದೆ',
'World map of art events ›':'ಕಲಾ ಉತ್ಸವಗಳ ವಿಶ್ವ ನಕ್ಷೆ ›','Art calendar: on now and next ›':'ಕಲಾ ಕ್ಯಾಲೆಂಡರ್: ಈಗ ಮತ್ತು ಮುಂದೆ ›','Curators across biennales ›':'ಬಿಯೆನಾಲೆಗಳಾದ್ಯಂತ ಕ್ಯುರೇಟರ್‌ಗಳು ›',
'Artists across events ›':'ಉತ್ಸವಗಳಾದ್ಯಂತ ಕಲಾವಿದರು ›','Find an event by country, state or city ›':'ದೇಶ, ರಾಜ್ಯ ಅಥವಾ ನಗರದ ಮೂಲಕ ಉತ್ಸವ ಹುಡುಕಿ ›','Events no longer held: an archive by type ›':'ಈಗ ನಡೆಯದ ಉತ್ಸವಗಳು: ಪ್ರಕಾರವಾರು ಆರ್ಕೈವ್ ›','Also this month:':'ಈ ತಿಂಗಳು ಇವೂ:',
'Founded by decade':'ದಶಕವಾರು ಸ್ಥಾಪನೆ','Notable art events worldwide':'ವಿಶ್ವದ ಪ್ರಮುಖ ಕಲಾ ಉತ್ಸವಗಳು','Data freshness':'ಮಾಹಿತಿ ಎಷ್ಟು ಹೊಸದು','Event of the month':'ತಿಂಗಳ ಉತ್ಸವ','Events by type':'ಪ್ರಕಾರವಾರು ಉತ್ಸವಗಳು','Top countries':'ಪ್ರಮುಖ ದೇಶಗಳು',
'Discover':'ಅನ್ವೇಷಣೆ','Editions':'ಆವೃತ್ತಿಗಳು','Artists':'ಕಲಾವಿದರು','Curators':'ಕ್ಯುರೇಟರ್‌ಗಳು','Overview':'ಅವಲೋಕನ','Numbers':'ಅಂಕಿಅಂಶಗಳು','Notable events':'ಪ್ರಮುಖ ಉತ್ಸವಗಳು','Data':'ಮಾಹಿತಿ',
'Map':'ನಕ್ಷೆ','Calendar':'ಕ್ಯಾಲೆಂಡರ್','World events':'ವಿಶ್ವ ಉತ್ಸವಗಳು','No longer held':'ಈಗ ನಡೆಯುತ್ತಿಲ್ಲ','Art events':'ಕಲಾ ಉತ್ಸವಗಳು','Where artists come from':'ಕಲಾವಿದರು ಎಲ್ಲಿಂದ ಬಂದವರು',
'Art calendar':'ಕಲಾ ಕ್ಯಾಲೆಂಡರ್','Coming next':'ಮುಂಬರುವವು','Just finished':'ಈಗಷ್ಟೇ ಮುಗಿದವು','likely on now':'ಬಹುಶಃ ಈಗ ನಡೆಯುತ್ತಿದೆ','Likely on now':'ಬಹುಶಃ ಈಗ ನಡೆಯುತ್ತಿದೆ',
'On now':'ಈಗ ನಡೆಯುತ್ತಿದೆ','Over':'ಮುಗಿದಿದೆ','dates TBC':'ದಿನಾಂಕ ಖಚಿತವಾಗಿಲ್ಲ','No events on record.':'ದಾಖಲೆಯಲ್ಲಿ ಉತ್ಸವಗಳಿಲ್ಲ.',
'Nothing on record for today.':'ಇಂದಿಗೆ ದಾಖಲೆಯಲ್ಲಿ ಏನೂ ಇಲ್ಲ.','Nothing on record yet.':'ಇನ್ನೂ ದಾಖಲೆಯಲ್ಲಿ ಏನೂ ಇಲ್ಲ.','Nothing in the last two months.':'ಕಳೆದ ಎರಡು ತಿಂಗಳಲ್ಲಿ ಏನೂ ಇಲ್ಲ.',
'Artists on record per edition':'ಪ್ರತಿ ಆವೃತ್ತಿಯ ದಾಖಲಿತ ಕಲಾವಿದರು','editions on record':'ದಾಖಲಿತ ಆವೃತ್ತಿಗಳು','latest edition on record':'ದಾಖಲೆಯ ಇತ್ತೀಚಿನ ಆವೃತ್ತಿ','curators':'ಕ್ಯುರೇಟರ್‌ಗಳು','artists':'ಕಲಾವಿದರು',
'Curator':'ಕ್ಯುರೇಟರ್','Artist':'ಕಲಾವಿದ','Sources':'ಮೂಲಗಳು','Official site ↗':'ಅಧಿಕೃತ ಜಾಲತಾಣ ↗','Official website':'ಅಧಿಕೃತ ಜಾಲತಾಣ',
'Held every year':'ಪ್ರತಿ ವರ್ಷ ನಡೆಯುತ್ತದೆ','Held every two years':'ಎರಡು ವರ್ಷಕ್ಕೊಮ್ಮೆ ನಡೆಯುತ್ತದೆ','Held every three years':'ಮೂರು ವರ್ಷಕ್ಕೊಮ್ಮೆ ನಡೆಯುತ್ತದೆ','Held every four years':'ನಾಲ್ಕು ವರ್ಷಕ್ಕೊಮ್ಮೆ ನಡೆಯುತ್ತದೆ','Held every five years':'ಐದು ವರ್ಷಕ್ಕೊಮ್ಮೆ ನಡೆಯುತ್ತದೆ','Held every ten years':'ಹತ್ತು ವರ್ಷಕ್ಕೊಮ್ಮೆ ನಡೆಯುತ್ತದೆ',
'Clear':'ತೆರವುಗೊಳಿಸಿ','‹ Prev':'‹ ಹಿಂದೆ','Next ›':'ಮುಂದೆ ›','0 results':'ಫಲಿತಾಂಶಗಳಿಲ್ಲ','No type recorded':'ಪ್ರಕಾರ ದಾಖಲಾಗಿಲ್ಲ',
'About ArtFest Guide':'ArtFest Guide ಬಗ್ಗೆ','Where the information comes from':'ಮಾಹಿತಿ ಎಲ್ಲಿಂದ ಬರುತ್ತದೆ','What to keep in mind':'ಗಮನದಲ್ಲಿಡಬೇಕಾದದ್ದು','How event types are worked out':'ಉತ್ಸವದ ಪ್ರಕಾರಗಳನ್ನು ಹೇಗೆ ನಿರ್ಧರಿಸಲಾಗುತ್ತದೆ',
'Open data':'ಮುಕ್ತ ಮಾಹಿತಿ','Idea and credit':'ಆಲೋಚನೆ ಮತ್ತು ಶ್ರೇಯ','Logos and images':'ಲಾಂಛನಗಳು ಮತ್ತು ಚಿತ್ರಗಳು','Your privacy':'ನಿಮ್ಮ ಖಾಸಗಿತನ','Use it as an app':'ಆ್ಯಪ್ ಆಗಿ ಬಳಸಿ',
'Corrections, removal and contact':'ತಿದ್ದುಪಡಿ, ತೆಗೆದುಹಾಕುವಿಕೆ ಮತ್ತು ಸಂಪರ್ಕ','Language (beta)':'ಭಾಷೆ (ಬೀಟಾ)',
'Menus, headings and buttons can be shown in Kannada or Hindi. Event names, people’s names, descriptions and data stay as published. These translations are new, so corrections from native speakers are welcome on GitHub.':'ಮೆನು, ಶೀರ್ಷಿಕೆಗಳು ಮತ್ತು ಬಟನ್‌ಗಳನ್ನು ಕನ್ನಡ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ತೋರಿಸಬಹುದು. ಉತ್ಸವಗಳ ಹೆಸರು, ವ್ಯಕ್ತಿಗಳ ಹೆಸರು, ವಿವರಣೆಗಳು ಮತ್ತು ಮಾಹಿತಿ ಪ್ರಕಟವಾದಂತೆಯೇ ಇರುತ್ತವೆ. ಈ ಅನುವಾದಗಳು ಹೊಸವು; ಕನ್ನಡ ಮತ್ತು ಹಿಂದಿ ಬಲ್ಲವರ ತಿದ್ದುಪಡಿಗಳನ್ನು GitHub‌ನಲ್ಲಿ ಸ್ವಾಗತಿಸುತ್ತೇವೆ.',
mon:['ಜನವರಿ','ಫೆಬ್ರವರಿ','ಮಾರ್ಚ್','ಏಪ್ರಿಲ್','ಮೇ','ಜೂನ್','ಜುಲೈ','ಆಗಸ್ಟ್','ಸೆಪ್ಟೆಂಬರ್','ಅಕ್ಟೋಬರ್','ನವೆಂಬರ್','ಡಿಸೆಂಬರ್'],
pat:[[/^All \((\S+)\)$/,'ಎಲ್ಲಾ ($1)'],[/^No type recorded \((\S+)\)$/,'ಪ್ರಕಾರ ದಾಖಲಾಗಿಲ್ಲ ($1)'],[/^No longer held \(ended (\d{4})\)$/,'ಈಗ ನಡೆಯುತ್ತಿಲ್ಲ ($1ರಲ್ಲಿ ಕೊನೆಗೊಂಡಿದೆ)'],
[/^past editions, (\d+) to (\d+)$/,'ಹಿಂದಿನ ಆವೃತ್ತಿಗಳು, $1 ರಿಂದ $2'],[/^curators and artists, (\S+) of them curators$/,'ಕ್ಯುರೇಟರ್‌ಗಳು ಮತ್ತು ಕಲಾವಿದರು, ಅವರಲ್ಲಿ $1 ಕ್ಯುರೇಟರ್‌ಗಳು'],
[/^Page (\d+) of (\d+)$/,'ಪುಟ $1 / $2'],[/^(\S+) editions?$/,'$1 ಆವೃತ್ತಿಗಳು'],[/^and (\S+) more$/,'ಮತ್ತು ಇನ್ನೂ $1'],[/^(\S+) types$/,'$1 ಪ್ರಕಾರಗಳು'],[/^(\S+) in all$/,'ಒಟ್ಟು $1'],
[/^until ([^·]+)$/,'$1ರವರೆಗೆ'],[/^Next: ([^·]+)$/,'ಮುಂದೆ: $1'],[/^[Uu]sually in ([^·]+)$/,'ಸಾಮಾನ್ಯವಾಗಿ $1 ತಿಂಗಳಲ್ಲಿ'],[/^(\d{4}) dates not confirmed$/,'$1ರ ದಿನಾಂಕ ಖಚಿತವಾಗಿಲ್ಲ'],[/^Likely over for (\d{4})$/,'$1ಕ್ಕೆ ಬಹುಶಃ ಮುಗಿದಿದೆ'],
[/^[Nn]ext expected (\d{4})$/,'ಮುಂದಿನದು $1ರಲ್ಲಿ ನಿರೀಕ್ಷಿತ'],[/^next expected (\d{4}), usually in (.+)$/,'ಮುಂದಿನದು $1ರಲ್ಲಿ ನಿರೀಕ್ಷಿತ, ಸಾಮಾನ್ಯವಾಗಿ $2 ತಿಂಗಳಲ್ಲಿ'],[/^expected (\d{4})$/,'$1ರಲ್ಲಿ ನಿರೀಕ್ಷಿತ'],[/^next (\d{4})$/,'ಮುಂದಿನದು $1'],[/^every (\d+) years$/,'$1 ವರ್ಷಕ್ಕೊಮ್ಮೆ'],
[/^(\S+) art events that Wikidata records as ended\. Years come from Wikidata\.$/,'$1 ಕಲಾ ಉತ್ಸವಗಳು ಕೊನೆಗೊಂಡಿವೆ ಎಂದು Wikidata ದಾಖಲಿಸಿದೆ. ವರ್ಷಗಳು Wikidataದಿಂದ ಬಂದಿವೆ.'],
[MON,'$1$2']]},
hi:{'Loading biennales, fairs and artists…':'बिएनाले, कला मेले और कलाकार लोड हो रहे हैं…','Search':'खोजें','Explore':'खोजबीन','About':'परिचय','All':'सभी','Close':'बंद करें','Region':'क्षेत्र',
'Biennales, art fairs and the people behind them':'बिएनाले, कला मेले और उनके पीछे के लोग','When the art world gathers, starting with India':'जब कला जगत एक जगह जुटता है: भारत से शुरुआत',
'art events held today':'आज भी होने वाले कला आयोजन','countries with an event':'कला आयोजन वाले देश','biennales':'बिएनाले','art fairs':'कला मेले',
'Happening now':'अभी जारी','Full calendar ›':'पूरा कैलेंडर ›','Next up':'आगे','In the guide':'गाइड में','Listed':'सूची में',
'World map of art events ›':'कला आयोजनों का विश्व नक्शा ›','Art calendar: on now and next ›':'कला कैलेंडर: अभी और आगे ›','Curators across biennales ›':'सभी बिएनाले के क्यूरेटर ›',
'Artists across events ›':'सभी आयोजनों के कलाकार ›','Find an event by country, state or city ›':'देश, राज्य या शहर से आयोजन खोजें ›','Events no longer held: an archive by type ›':'अब न होने वाले आयोजन: प्रकार के अनुसार संग्रह ›','Also this month:':'इस महीने ये भी:',
'Founded by decade':'दशक के अनुसार स्थापना','Notable art events worldwide':'दुनिया के प्रमुख कला आयोजन','Data freshness':'डेटा कितना ताज़ा है','Event of the month':'इस महीने का आयोजन','Events by type':'प्रकार के अनुसार आयोजन','Top countries':'प्रमुख देश',
'Discover':'खोज','Editions':'संस्करण','Artists':'कलाकार','Curators':'क्यूरेटर','Overview':'सारांश','Numbers':'आँकड़े','Notable events':'प्रमुख आयोजन','Data':'डेटा',
'Map':'नक्शा','Calendar':'कैलेंडर','World events':'विश्व आयोजन','No longer held':'अब आयोजित नहीं','Art events':'कला आयोजन','Where artists come from':'कलाकार कहाँ से हैं',
'Art calendar':'कला कैलेंडर','Coming next':'आगामी','Just finished':'अभी समाप्त','likely on now':'शायद अभी जारी','Likely on now':'शायद अभी जारी',
'On now':'अभी जारी','Over':'समाप्त','dates TBC':'तारीखें तय नहीं','No events on record.':'रिकॉर्ड में कोई आयोजन नहीं।',
'Nothing on record for today.':'आज के लिए रिकॉर्ड में कुछ नहीं।','Nothing on record yet.':'अभी रिकॉर्ड में कुछ नहीं।','Nothing in the last two months.':'पिछले दो महीनों में कुछ नहीं।',
'Artists on record per edition':'हर संस्करण के दर्ज कलाकार','editions on record':'दर्ज संस्करण','latest edition on record':'दर्ज सबसे नया संस्करण','curators':'क्यूरेटर','artists':'कलाकार',
'Curator':'क्यूरेटर','Artist':'कलाकार','Sources':'स्रोत','Official site ↗':'आधिकारिक साइट ↗','Official website':'आधिकारिक वेबसाइट',
'Held every year':'हर साल होता है','Held every two years':'हर दो साल में होता है','Held every three years':'हर तीन साल में होता है','Held every four years':'हर चार साल में होता है','Held every five years':'हर पाँच साल में होता है','Held every ten years':'हर दस साल में होता है',
'Clear':'साफ़ करें','‹ Prev':'‹ पिछला','Next ›':'अगला ›','0 results':'कोई परिणाम नहीं','No type recorded':'प्रकार दर्ज नहीं',
'About ArtFest Guide':'ArtFest Guide के बारे में','Where the information comes from':'जानकारी कहाँ से आती है','What to keep in mind':'ध्यान रखने योग्य बातें','How event types are worked out':'आयोजनों के प्रकार कैसे तय होते हैं',
'Open data':'खुला डेटा','Idea and credit':'विचार और श्रेय','Logos and images':'लोगो और चित्र','Your privacy':'आपकी निजता','Use it as an app':'ऐप की तरह इस्तेमाल करें',
'Corrections, removal and contact':'सुधार, हटाना और संपर्क','Language (beta)':'भाषा (बीटा)',
'Menus, headings and buttons can be shown in Kannada or Hindi. Event names, people’s names, descriptions and data stay as published. These translations are new, so corrections from native speakers are welcome on GitHub.':'मेनू, शीर्षक और बटन कन्नड़ या हिन्दी में दिखाए जा सकते हैं। आयोजनों के नाम, लोगों के नाम, विवरण और डेटा जैसा प्रकाशित हुआ वैसा ही रहता है। ये अनुवाद नए हैं, इसलिए हिन्दी और कन्नड़ जानने वालों के सुधारों का GitHub पर स्वागत है।',
mon:['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'],
pat:[[/^All \((\S+)\)$/,'सभी ($1)'],[/^No type recorded \((\S+)\)$/,'प्रकार दर्ज नहीं ($1)'],[/^No longer held \(ended (\d{4})\)$/,'अब आयोजित नहीं ($1 में समाप्त)'],
[/^past editions, (\d+) to (\d+)$/,'पिछले संस्करण, $1 से $2'],[/^curators and artists, (\S+) of them curators$/,'क्यूरेटर और कलाकार, इनमें $1 क्यूरेटर'],
[/^Page (\d+) of (\d+)$/,'पृष्ठ $1 / $2'],[/^(\S+) editions?$/,'$1 संस्करण'],[/^and (\S+) more$/,'और $1'],[/^(\S+) types$/,'$1 प्रकार'],[/^(\S+) in all$/,'कुल $1'],
[/^until ([^·]+)$/,'$1 तक'],[/^Next: ([^·]+)$/,'अगला: $1'],[/^[Uu]sually in ([^·]+)$/,'आम तौर पर $1 में'],[/^(\d{4}) dates not confirmed$/,'$1 की तारीखें तय नहीं'],[/^Likely over for (\d{4})$/,'$1 के लिए शायद समाप्त'],
[/^[Nn]ext expected (\d{4})$/,'अगला $1 में अपेक्षित'],[/^next expected (\d{4}), usually in (.+)$/,'अगला $1 में अपेक्षित, आम तौर पर $2 में'],[/^expected (\d{4})$/,'$1 में अपेक्षित'],[/^next (\d{4})$/,'अगला $1'],[/^every (\d+) years$/,'हर $1 साल में'],
[/^(\S+) art events that Wikidata records as ended\. Years come from Wikidata\.$/,'$1 कला आयोजनों को Wikidata समाप्त दर्ज करता है। वर्ष Wikidata से हैं।'],
[MON,'$1$2']]}
};
var EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var lang='en',orig=new WeakMap(),busy=false,queued=false;
try{lang=localStorage.getItem('artfest_lang')||'en'}catch(e){}
if(!D[lang])lang='en';
// Month names are only swapped inside strings a pattern matched, i.e. our own date and status text, never in data.
function months(s,d){return s.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/g,function(m,k){return d.mon[EN.indexOf(k)]})}
function one(t,d){if(Object.prototype.hasOwnProperty.call(d,t)&&typeof d[t]==='string')return d[t];
for(var i=0;i<d.pat.length;i++)if(d.pat[i][0].test(t))return months(t.replace(d.pat[i][0],d.pat[i][1]),d);return null}
// "Likely on now · usually in November" and "Calendar month · 12": translate each ' · ' part, if any part is ours.
function tr(s){var d=D[lang];if(!d)return null;var t=s.trim();if(!t)return null;var r=one(t,d);
if(r===null&&t.indexOf(' · ')>0){var hit=false,parts=t.split(' · ').map(function(p){var x=one(p,d);if(x!==null){hit=true;return x}return p});if(hit)r=months(parts.join(' · '),d)}
return r===null?null:s.replace(t,r)}
function walk(root){busy=true;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode&&n.parentNode.nodeName;return p==='SCRIPT'||p==='STYLE'?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}}),n,list=[];while((n=w.nextNode()))list.push(n);
list.forEach(function(n){var o=orig.get(n);if(o===undefined){if(lang==='en')return;o=n.nodeValue;orig.set(n,o)}
var v=lang==='en'?o:(tr(o)||o);if(n.nodeValue!==v)n.nodeValue=v});
document.documentElement.lang=lang;busy=false}
function mark(){[].forEach.call(document.querySelectorAll('[data-lang]'),function(x){x.classList.toggle('on',x.dataset.lang===lang);x.setAttribute('aria-pressed',x.dataset.lang===lang)})}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;walk(document.body);mark()})}
function setLang(l){lang=D[l]?l:'en';try{localStorage.setItem('artfest_lang',lang)}catch(e){}walk(document.body);mark()}
new MutationObserver(function(){if(busy)return;if(lang!=='en')schedule();else mark()}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
document.documentElement.lang=lang;
window.AFI18N={set:setLang,get:function(){return lang},tr:function(s,l){var k=lang;lang=l;var r=tr(s);lang=k;return r}};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-lang]');if(b)setLang(b.dataset.lang)});
window.addEventListener('load',function(){if(lang!=='en')walk(document.body);mark()});
})();
