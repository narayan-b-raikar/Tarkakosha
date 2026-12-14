// Tarkakosha: the contributor guide, in Sanskrit, Hindi, Kannada and English
// (in that order), shown whole whatever the interface language is.
// Button names are quoted as the interface shows them in that language;
// Hindi readers see the Sanskrit interface, so its guide quotes Sanskrit names.
import { h } from './util.js';
import { t } from './ui.js';

export const GUIDES = [
  {
    lang: 'sa',
    name: 'संस्कृतम्',
    title: 'ग्रन्थानां संशोधनाय मार्गदर्शिका',
    intro: [
      'तर्ककोषे कोऽपि दोषं शोधयितुं शक्नोति। तदर्थं निःशुल्कं GitHub खातम् एकमेव आवश्यकम्। GitHub इति जालस्थाने तर्ककोषस्य ग्रन्थाः रक्षिताः सन्ति। तत्र प्रवेशः GitHub संस्थायाः एव अधिकृतः प्रवेशः; सः निःशुल्कः, भारते अपि ईमेल्-सङ्केतेन सुकरं कार्यं करोति।',
    ],
    sections: [
      { h: 'प्रथमम् (एकवारमेव)', ul: [
        'github.com/signup इति पृष्ठे स्वस्य ईमेल्-सङ्केतेन गूढशब्देन च निःशुल्कं खातं रचयतु। GitHub भवतः ईमेल्-सङ्केतं प्रति एकं सङ्ख्यासङ्केतं प्रेषयति; तेन खातं दृढीकरोतु।',
        'भवता कृतानां संशोधनानां पार्श्वे भवतः GitHub-नाम सर्वेभ्यः दृश्यते।',
        '"विन्यासाः" इत्यत्र अन्तरापृष्ठभाषा संस्कृतं, कन्नडम्, आङ्ग्लं वा चेतुं शक्यते। अधः गुण्डिकानां नामानि संस्कृतान्तरापृष्ठे यथा सन्ति तथा दत्तानि।',
      ] },
      { h: 'कतिचन पदानां संशोधनम्', ol: [
        'भागम् उद्घाट्य यस्मिन् अंशे दोषः अस्ति, तस्य अधः "… इत्यस्य संशोधनम्" इति सम्पर्कं नुदतु। पूर्वं दोषयुक्तानि पदानि चिनोतु चेत्, तानि स्वयमेव पूर्यन्ते।',
        '"कतिचन पदानि शोधयतु" इति चिनोतु।',
        '"पाठे इदानीं विद्यमानानि पदानि" इत्यत्र कतिचन पदानि यथावत् लिखतु, यथा तानि तस्मिन् अंशे एकवारमेव भवेयुः। देवनागर्यां कन्नडलिप्यां वा लेखितुं शक्यते।',
        '"शुद्धानि पदानि" इत्यत्र तान्येव पदानि शुद्धरूपेण लिखतु।',
        '"GitHub द्वारा प्रेष्यताम्" इति नुदतु। सर्वं पूरितं GitHub पृष्ठम् उद्घटते। आवश्यकं चेत् तत्र प्रविश्य "Create" इति नुदतु।',
      ] },
      { h: 'पाठभेदयोजनम्', p: [
        '"पाठभेदं तस्य आकरेण सह योजयतु" इति चित्वा पाठे विद्यमानानि पदानि, पाठभेदं, तस्य आकरं (संस्करणं पृष्ठसङ्ख्या च, मातृका वा) लिखतु। पाठभेदः आकरेण सह भागस्य अधः दृश्यते; मूलपाठः न परिवर्तते।',
      ] },
      { h: 'शोधनस्थितिः', p: [
        'प्रत्येकः भागः "अशोधितम्", "एकवारं शोधितम्", "पुनः परीक्षितम् (प्रमाणितम्)" इति तिसृषु स्थितिषु एकस्यां भवति। मुद्रितसंस्करणेन सह सावधानं पठित्वा "अस्य भागस्य शोधनस्थितिं निर्दिशतु" इति चिनोतु। प्रत्येकस्य ग्रन्थस्य प्रथमपृष्ठे स्थित्यनुसारं भागाः द्रष्टुं शक्यन्ते, येन किम् अद्यापि पठनीयम् इति ज्ञायते।',
      ] },
      { h: 'दोषसूचना', p: [
        'शुद्धः पाठः कः इति निश्चयः नास्ति चेत्, "दोषं केवलं सूचयतु" इति चित्वा समस्यां वर्णयतु। सम्पादकः तां परीक्षिष्यते।',
      ] },
      { h: 'अनन्तरं किं भवति', ul: [
        'सम्पादकानां, येषां पञ्च संशोधनानि पूर्वमेव स्वीकृतानि तेषां च संशोधनानि कतिपयनिमेषेषु जालस्थाने दृश्यन्ते।',
        'अन्यानि संशोधनानि सम्पादकस्य अनुमोदनं प्रतीक्षन्ते। उद्घटिते GitHub पृष्ठे तत् द्रष्टुं शक्यते; GitHub च भवन्तं सूचयति।',
        'स्वीकृते सति भागस्य अधः "संशोधकाः:" इत्यत्र भवतः GitHub-नाम दृश्यते।',
      ] },
      { h: 'चर्चा इतिहासः च', ul: [
        '"अस्य भागस्य चर्चाः (GitHub)" इत्यत्र अस्य भागस्य विषये प्रश्नाः दृश्यन्ते; "नूतनां चर्चाम् आरभताम्" इत्यनेन नूतना चर्चा आरभ्यते।',
        '"परिवर्तनेतिहासः" इत्यत्र जालस्थानद्वारा कृतानि सर्वाणि संशोधनानि, केन कदा कृतानि इति सहितानि, दृश्यन्ते। "इदं परिवर्तनं निवर्तयितुं प्रस्तावयतु" इत्यनेन संशोधनस्य निवर्तनाय प्रपत्रं पूर्यते।',
      ] },
      { h: 'बृहत्परिवर्तनानि', p: [
        'सम्पूर्णभागस्य, तस्य स्थानस्य अंशानां वा परिवर्तनाय, नूतनभागस्य ग्रन्थस्य वा योजनाय सूच्यां "योगदानम्" इति पूर्णं प्रपत्रम् उपयुज्यताम्।',
      ] },
    ],
  },
  {
    lang: 'hi',
    name: 'हिन्दी',
    title: 'ग्रंथों में सुधार करने की मार्गदर्शिका',
    intro: [
      'तर्ककोष में कोई भी व्यक्ति गलती सुधार सकता है। इसके लिए केवल एक निःशुल्क GitHub खाता चाहिए। GitHub वह वेबसाइट है जहाँ तर्ककोष के ग्रंथ रखे जाते हैं। इसका साइन-इन GitHub का अपना आधिकारिक साइन-इन है; यह निःशुल्क है और भारत में ईमेल पते से आसानी से काम करता है।',
    ],
    sections: [
      { h: 'शुरू करने से पहले (केवल एक बार)', ul: [
        'github.com/signup पर अपने ईमेल पते और पासवर्ड से निःशुल्क खाता बनाइए। GitHub आपके ईमेल पर एक कोड भेजता है; उससे खाते की पुष्टि कीजिए।',
        'आपके सुधारों के साथ आपका GitHub उपयोगकर्ता-नाम सबको दिखाई देता है।',
        'वेबसाइट की भाषा "विन्यासाः" (सेटिंग्स) में संस्कृत, कन्नड़ या अंग्रेज़ी चुनी जा सकती है। नीचे बटनों के नाम संस्कृत में वैसे ही दिए गए हैं जैसे वेबसाइट पर दिखते हैं।',
      ] },
      { h: 'कुछ शब्द सुधारना', ol: [
        'वह अंश खोलिए जिसमें गलती है, और गलत भाग के नीचे "… इत्यस्य संशोधनम्" कड़ी दबाइए। अगर पहले गलत शब्दों को चुन लें, तो वे अपने-आप भर जाते हैं।',
        '"कतिचन पदानि शोधयतु" (कुछ शब्द सुधारें) चुनिए।',
        '"पाठे इदानीं विद्यमानानि पदानि" में कुछ शब्द ठीक वैसे ही लिखिए जैसे वे अभी हैं, इतने कि वे उस भाग में एक ही बार आएँ। आप देवनागरी या कन्नड़ लिपि में लिख सकते हैं।',
        '"शुद्धानि पदानि" में वही शब्द सही रूप में लिखिए।',
        '"GitHub द्वारा प्रेष्यताम्" दबाइए। GitHub का पृष्ठ सब कुछ भरा हुआ खुलेगा। माँगे तो साइन-इन कीजिए, फिर "Create" दबाइए।',
      ] },
      { h: 'पाठभेद जोड़ना', p: [
        '"पाठभेदं तस्य आकरेण सह योजयतु" चुनिए। पाठ में अभी जो शब्द हैं, दूसरा पाठ और उसका स्रोत (संस्करण और पृष्ठ, या पांडुलिपि) लिखिए। पाठभेद अपने स्रोत के साथ अंश के नीचे दिखता है; मूल पाठ नहीं बदलता।',
      ] },
      { h: 'शोधन-स्थिति', p: [
        'हर अंश तीन में से एक स्थिति में होता है: "अशोधितम्" (अभी जाँचा नहीं गया), "एकवारं शोधितम्" (एक बार जाँचा गया) और "पुनः परीक्षितम् (प्रमाणितम्)" (दोबारा जाँचा गया)। किसी मुद्रित संस्करण से ध्यान से मिलाने के बाद "अस्य भागस्य शोधनस्थितिं निर्दिशतु" चुनिए। हर ग्रंथ के पहले पृष्ठ पर स्थिति के अनुसार अंशों की सूची देखी जा सकती है, जिससे पता चलता है कि क्या अभी पढ़ना बाकी है।',
      ] },
      { h: 'गलती की सूचना', p: [
        'अगर सही पाठ के बारे में आप निश्चित नहीं हैं, तो "दोषं केवलं सूचयतु" चुनकर समस्या लिखिए। संपादक उसे देखेंगे।',
      ] },
      { h: 'इसके बाद क्या होता है', ul: [
        'संपादकों के, और जिनके पाँच सुधार पहले स्वीकार हो चुके हैं उनके, सुधार कुछ ही मिनटों में वेबसाइट पर दिखने लगते हैं।',
        'बाकी सुधार संपादक की स्वीकृति की प्रतीक्षा करते हैं। खुले हुए GitHub पृष्ठ पर इसे देखा जा सकता है, और GitHub आपको सूचना भी देता है।',
        'स्वीकार होने पर अंश के नीचे "संशोधकाः:" में आपका GitHub नाम दिखता है।',
      ] },
      { h: 'चर्चा और इतिहास', ul: [
        '"अस्य भागस्य चर्चाः (GitHub)" में इस अंश के बारे में प्रश्न दिखते हैं; "नूतनां चर्चाम् आरभताम्" से नई चर्चा शुरू होती है।',
        '"परिवर्तनेतिहासः" में वेबसाइट से किए गए सभी सुधार दिखते हैं, साथ में किसने और कब किए। "इदं परिवर्तनं निवर्तयितुं प्रस्तावयतु" से किसी सुधार को वापस लेने का फ़ॉर्म भर जाता है।',
      ] },
      { h: 'बड़े बदलाव', p: [
        'पूरे अंश, उसके स्थान या भागों को बदलने के लिए, या नया अंश या ग्रंथ जोड़ने के लिए, मेनू में "योगदानम्" का पूरा फ़ॉर्म इस्तेमाल कीजिए।',
      ] },
    ],
  },
  {
    lang: 'kn',
    name: 'ಕನ್ನಡ',
    title: 'ಗ್ರಂಥಗಳನ್ನು ತಿದ್ದುವ ಮಾರ್ಗದರ್ಶಿ',
    intro: [
      'ತರ್ಕಕೋಷದಲ್ಲಿ ಯಾರು ಬೇಕಾದರೂ ತಪ್ಪನ್ನು ತಿದ್ದಬಹುದು. ಇದಕ್ಕೆ ಉಚಿತ GitHub ಖಾತೆಯೊಂದೇ ಸಾಕು. ತರ್ಕಕೋಷದ ಗ್ರಂಥಗಳನ್ನು ಇಡುವ ಜಾಲತಾಣವೇ GitHub. ಅದರ ಸೈನ್-ಇನ್ GitHub ಸಂಸ್ಥೆಯದೇ ಅಧಿಕೃತ ಸೈನ್-ಇನ್; ಅದು ಉಚಿತ, ಮತ್ತು ಭಾರತದಲ್ಲಿ ಈಮೇಲ್ ವಿಳಾಸದೊಂದಿಗೆ ಸುಲಭವಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ.',
    ],
    sections: [
      { h: 'ಮೊದಲು (ಒಮ್ಮೆ ಮಾತ್ರ)', ul: [
        'github.com/signup ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ಈಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್‌ನಿಂದ ಉಚಿತ ಖಾತೆ ತೆರೆಯಿರಿ. GitHub ನಿಮ್ಮ ಈಮೇಲ್‌ಗೆ ಒಂದು ಕೋಡ್ ಕಳುಹಿಸುತ್ತದೆ; ಅದರಿಂದ ಖಾತೆಯನ್ನು ದೃಢೀಕರಿಸಿ.',
        'ನೀವು ಮಾಡಿದ ತಿದ್ದುಪಡಿಗಳ ಪಕ್ಕದಲ್ಲಿ ನಿಮ್ಮ GitHub ಬಳಕೆದಾರ ಹೆಸರು ಎಲ್ಲರಿಗೂ ಕಾಣುತ್ತದೆ.',
        'ಪರದೆಯ ಭಾಷೆಯನ್ನು "ಆಯ್ಕೆಗಳು" ಎಂಬಲ್ಲಿ ಕನ್ನಡ, ಸಂಸ್ಕೃತ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಿಸಬಹುದು. ಕೆಳಗಿನ ಗುಂಡಿಗಳ ಹೆಸರುಗಳು ಕನ್ನಡ ಪರದೆಯಲ್ಲಿರುವಂತೆಯೇ ಇವೆ.',
      ] },
      { h: 'ಕೆಲವು ಪದಗಳನ್ನು ತಿದ್ದುವುದು', ol: [
        'ತಪ್ಪು ಇರುವ ಭಾಗವನ್ನು ತೆರೆದು, ತಪ್ಪಿರುವ ಅಂಶದ ಕೆಳಗಿನ "… ತಿದ್ದಿ" ಕೊಂಡಿಯನ್ನು ಒತ್ತಿ. ಮೊದಲೇ ತಪ್ಪು ಪದಗಳನ್ನು ಆಯ್ದುಕೊಂಡರೆ ಅವು ತಾವಾಗಿಯೇ ತುಂಬಿಕೊಳ್ಳುತ್ತವೆ.',
        '"ಕೆಲವು ಪದಗಳನ್ನು ತಿದ್ದಿ" ಆಯ್ಕೆಮಾಡಿ.',
        '"ಪಠ್ಯದಲ್ಲಿ ಈಗ ಇರುವ ಪದಗಳು" ಎಂಬಲ್ಲಿ ಈಗ ಇರುವಂತೆಯೇ ಕೆಲವು ಪದಗಳನ್ನು ಬರೆಯಿರಿ; ಅವು ಆ ಅಂಶದಲ್ಲಿ ಒಮ್ಮೆ ಮಾತ್ರ ಬರುವಷ್ಟು ಇರಲಿ. ದೇವನಾಗರಿ ಅಥವಾ ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಬರೆಯಬಹುದು.',
        '"ಸರಿಯಾದ ಪದಗಳು" ಎಂಬಲ್ಲಿ ಅದೇ ಪದಗಳನ್ನು ಸರಿಯಾದ ರೂಪದಲ್ಲಿ ಬರೆಯಿರಿ.',
        '"GitHub ಮೂಲಕ ಕಳುಹಿಸಿ" ಒತ್ತಿ. ಎಲ್ಲವೂ ತುಂಬಿದ GitHub ಪುಟ ತೆರೆಯುತ್ತದೆ. ಕೇಳಿದರೆ ಸೈನ್-ಇನ್ ಆಗಿ, ಬಳಿಕ "Create" ಒತ್ತಿ.',
      ] },
      { h: 'ಪಾಠಭೇದ ಸೇರಿಸುವುದು', p: [
        '"ಪಾಠಭೇದವನ್ನು ಅದರ ಆಕರದೊಂದಿಗೆ ಸೇರಿಸಿ" ಆಯ್ಕೆಮಾಡಿ. ಪಠ್ಯದಲ್ಲಿ ಈಗ ಇರುವ ಪದಗಳು, ಪಾಠಭೇದ ಮತ್ತು ಅದರ ಆಕರ (ಆವೃತ್ತಿ ಮತ್ತು ಪುಟ, ಅಥವಾ ಹಸ್ತಪ್ರತಿ) ಬರೆಯಿರಿ. ಪಾಠಭೇದ ಅದರ ಆಕರದೊಂದಿಗೆ ಭಾಗದ ಕೆಳಗೆ ಕಾಣುತ್ತದೆ; ಮೂಲಪಠ್ಯ ಬದಲಾಗುವುದಿಲ್ಲ.',
      ] },
      { h: 'ಶೋಧನ ಸ್ಥಿತಿ', p: [
        'ಪ್ರತಿ ಭಾಗವೂ "ಇನ್ನೂ ಶೋಧಿಸಿಲ್ಲ", "ಒಮ್ಮೆ ಶೋಧಿಸಲಾಗಿದೆ", "ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ (ಪ್ರಮಾಣಿತ)" ಎಂಬ ಮೂರರಲ್ಲಿ ಒಂದು ಸ್ಥಿತಿಯಲ್ಲಿರುತ್ತದೆ. ಮುದ್ರಿತ ಆವೃತ್ತಿಯೊಂದಿಗೆ ಎಚ್ಚರಿಕೆಯಿಂದ ಹೋಲಿಸಿ ಓದಿದ ಮೇಲೆ "ಈ ಭಾಗದ ಶೋಧನ ಸ್ಥಿತಿಯನ್ನು ಗುರುತಿಸಿ" ಆಯ್ಕೆಮಾಡಿ. ಪ್ರತಿ ಗ್ರಂಥದ ಮೊದಲ ಪುಟದಲ್ಲಿ ಸ್ಥಿತಿಯ ಪ್ರಕಾರ ಭಾಗಗಳ ಪಟ್ಟಿಯನ್ನು ನೋಡಬಹುದು; ಇನ್ನೂ ಏನನ್ನು ಓದಬೇಕು ಎಂಬುದು ಅದರಿಂದ ತಿಳಿಯುತ್ತದೆ.',
      ] },
      { h: 'ದೋಷದ ಸೂಚನೆ', p: [
        'ಸರಿಯಾದ ಪಾಠ ಯಾವುದು ಎಂದು ಖಚಿತವಿಲ್ಲದಿದ್ದರೆ "ದೋಷವನ್ನು ಮಾತ್ರ ತಿಳಿಸಿ" ಆಯ್ಕೆಮಾಡಿ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ. ಸಂಪಾದಕರು ಅದನ್ನು ನೋಡುತ್ತಾರೆ.',
      ] },
      { h: 'ಬಳಿಕ ಏನಾಗುತ್ತದೆ', ul: [
        'ಸಂಪಾದಕರ ಮತ್ತು ಈಗಾಗಲೇ ಐದು ತಿದ್ದುಪಡಿಗಳು ಸ್ವೀಕೃತವಾದವರ ತಿದ್ದುಪಡಿಗಳು ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ಜಾಲತಾಣದಲ್ಲಿ ಕಾಣುತ್ತವೆ.',
        'ಉಳಿದ ತಿದ್ದುಪಡಿಗಳು ಸಂಪಾದಕರ ಅನುಮೋದನೆಗಾಗಿ ಕಾಯುತ್ತವೆ. ತೆರೆದ GitHub ಪುಟದಲ್ಲಿ ಇದನ್ನು ನೋಡಬಹುದು; GitHub ನಿಮಗೆ ಸೂಚನೆಯನ್ನೂ ಕಳುಹಿಸುತ್ತದೆ.',
        'ಸ್ವೀಕೃತವಾದ ಮೇಲೆ ಭಾಗದ ಕೆಳಗೆ "ತಿದ್ದಿದವರು:" ಎಂಬಲ್ಲಿ ನಿಮ್ಮ GitHub ಹೆಸರು ಕಾಣುತ್ತದೆ.',
      ] },
      { h: 'ಚರ್ಚೆ ಮತ್ತು ಇತಿಹಾಸ', ul: [
        '"ಈ ಭಾಗದ ಚರ್ಚೆಗಳು (GitHub)" ಎಂಬಲ್ಲಿ ಈ ಭಾಗದ ಬಗೆಗಿನ ಪ್ರಶ್ನೆಗಳು ಕಾಣುತ್ತವೆ; "ಹೊಸ ಚರ್ಚೆ ಆರಂಭಿಸಿ" ಎಂಬುದರಿಂದ ಹೊಸ ಚರ್ಚೆ ಶುರುವಾಗುತ್ತದೆ.',
        '"ಬದಲಾವಣೆಗಳ ಇತಿಹಾಸ" ಎಂಬಲ್ಲಿ ಜಾಲತಾಣದ ಮೂಲಕ ಮಾಡಿದ ಎಲ್ಲ ತಿದ್ದುಪಡಿಗಳು, ಯಾರು ಯಾವಾಗ ಮಾಡಿದರು ಎಂಬುದರೊಂದಿಗೆ, ಕಾಣುತ್ತವೆ. "ಈ ಬದಲಾವಣೆಯನ್ನು ಹಿಂಪಡೆಯಲು ಸೂಚಿಸಿ" ಎಂಬುದರಿಂದ ತಿದ್ದುಪಡಿಯನ್ನು ಹಿಂಪಡೆಯುವ ನಮೂನೆ ತುಂಬಿಕೊಳ್ಳುತ್ತದೆ.',
      ] },
      { h: 'ದೊಡ್ಡ ಬದಲಾವಣೆಗಳು', p: [
        'ಇಡೀ ಭಾಗ, ಅದರ ಸ್ಥಾನ ಅಥವಾ ಅಂಶಗಳನ್ನು ಬದಲಿಸಲು, ಅಥವಾ ಹೊಸ ಭಾಗ ಅಥವಾ ಗ್ರಂಥವನ್ನು ಸೇರಿಸಲು, ಮೆನುವಿನ "ಕೊಡುಗೆ ನೀಡಿ" ಪೂರ್ಣ ನಮೂನೆಯನ್ನು ಬಳಸಿ.',
      ] },
    ],
  },
  {
    lang: 'en',
    name: 'English',
    title: 'How to correct and improve the texts',
    intro: [
      'Anyone can correct a mistake in Tarkakosha. All you need is a free GitHub account. GitHub is the website where the texts of Tarkakosha are kept. Its sign-in is GitHub\'s own official sign-in; it is free and works in India with an email address.',
    ],
    sections: [
      { h: 'Before you begin (once only)', ul: [
        'Create a free account at github.com/signup with your email address and a password. GitHub sends a code to your email to confirm the account.',
        'Your GitHub user name is shown publicly next to the changes you make.',
        'Under "Settings" you can set the interface language to Sanskrit, Kannada or English. The button names below are as the English interface shows them.',
      ] },
      { h: 'Correct a few words', ol: [
        'Open the passage and press the "Correct …" link under the part that has the mistake. If you select the wrong words first, they are filled in for you.',
        'Choose "Correct a few words".',
        'In "Words now in the text", write a few words exactly as they are now, enough that they occur only once in that part. You can type in Devanagari or Kannada script.',
        'In "Corrected words", write the same words as they should be.',
        'Press "Send through GitHub". GitHub opens with everything filled in. Sign in if asked, then press "Create".',
      ] },
      { h: 'Add a variant reading', p: [
        'Choose "Add a variant reading with its source". Write the words now in the text, the other reading, and its source (edition and page, or manuscript). The reading is shown under the passage with its source; the main text does not change.',
      ] },
      { h: 'Proofreading status', p: [
        'Every passage is "Not yet proofread", "Proofread once" or "Checked again (verified)". After reading a passage carefully against a printed edition, choose "Set the proofreading status of this passage". On the first page of each text you can list the passages by status, to see what still needs reading.',
      ] },
      { h: 'Report an error', p: [
        'If you are not sure of the right reading, choose "Only report an error" and describe the problem. An editor will look at it.',
      ] },
      { h: 'What happens next', ul: [
        'Changes from the editors, and from contributors who already have five changes applied, appear on the site within a few minutes.',
        'Other changes wait until an editor approves them. You can follow this on the GitHub page that opened, and GitHub notifies you.',
        'Once a change is applied, your GitHub name appears under "Corrected by:" on the passage.',
      ] },
      { h: 'Discussion and history', ul: [
        '"Discussions on this passage (GitHub)" lists questions about the passage; "Start a new discussion" opens a new one.',
        '"History of changes" shows every correction made through the site, with who made it and when. "Propose undoing this change" fills in the form to reverse a correction.',
      ] },
      { h: 'Larger changes', p: [
        'To change a whole passage, its place or its parts, or to add a new passage or text, use the full form under "Contribute" in the menu.',
      ] },
    ],
  },
];

export function viewHelp() {
  const body = [h('h1', { tabindex: '-1' }, t('guide'))];
  body.push(h('nav', { class: 'lang-jump', 'aria-label': t('guide') },
    h('ul', { class: 'plain inline-list' }, GUIDES.map((g) => h('li', {},
      h('a', {
        href: `#help-${g.lang}`,
        lang: g.lang,
        onclick: (e) => {
          e.preventDefault();
          const target = document.getElementById(`help-${g.lang}`);
          target?.focus();
          target?.scrollIntoView();
        },
      }, g.name))))));
  for (const g of GUIDES) {
    const sec = h('section', { class: 'guide', lang: g.lang, 'aria-labelledby': `help-${g.lang}` },
      h('h2', { id: `help-${g.lang}`, tabindex: '-1' }, g.title),
      g.intro.map((p) => h('p', {}, p)));
    for (const s of g.sections) {
      sec.append(h('h3', {}, s.h));
      if (s.p) s.p.forEach((p) => sec.append(h('p', {}, p)));
      if (s.ol) sec.append(h('ol', {}, s.ol.map((x) => h('li', {}, x))));
      if (s.ul) sec.append(h('ul', {}, s.ul.map((x) => h('li', {}, x))));
    }
    body.push(sec);
  }
  return { title: `${t('guide')} – ${t('site_title')}`, body };
}
