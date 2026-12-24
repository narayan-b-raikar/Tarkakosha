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
      'तर्ककोषे कोऽपि दोषं शोधयितुं शक्नोति। तदर्थं निःशुल्कम् एकं GitHub खातम् एव आवश्यकम्। GitHub इति जालस्थाने तर्ककोषस्य ग्रन्थाः रक्ष्यन्ते।',
    ],
    sections: [
      { h: 'प्रथमम् (एकवारमेव)', ul: [
        'github.com/signup इति पृष्ठे स्वस्य ईमेल्-सङ्केतेन गूढशब्देन च निःशुल्कं खातं रच्यताम्। GitHub भवतः ईमेल्-सङ्केतं प्रति एकं सङ्ख्यासङ्केतं प्रेषयति; तेन खातं दृढीक्रियताम्।',
        'भवता कृतानां संशोधनानां पार्श्वे भवतः GitHub-नाम सर्वैः दृश्यते।',
        '"विन्यासाः" इत्यत्र अन्तरापृष्ठभाषा संस्कृतं कन्नडम् आङ्ग्लं वा इति चेतुं शक्यते। अधः गुण्डिकानां नामानि संस्कृतान्तरापृष्ठे यथा सन्ति तथैव दत्तानि।',
      ] },
      { h: 'अशुद्धपाठस्य संशोधनम्', ol: [
        'संशोध्यः भागः उद्घाट्यताम्। पाठस्य अन्ते "शोधनविकल्पाः" इत्यत्र प्रत्येकस्य अंशस्य कृते "… संशोध्यताम्" इति गुण्डिका अस्ति; यस्मिन् अंशे दोषः अस्ति तस्य गुण्डिका नुद्यताम्। यदि पूर्वमेव पाठे अशुद्धानि पदानि चीयन्ते, तर्हि लेखनस्थानं तत्रैव भवति।',
        'तस्य अंशस्य सम्पूर्णः पाठः स्वस्थाने एव लेखनपेटिकायाम् उद्घटते। यत्र दोषः अस्ति तत्रैव परिवर्त्यताम्, अन्यत् सर्वं यथावत् त्यज्यताम्। देवनागर्यां कन्नडलिप्यां वा लेखितुं शक्यते। एकस्मिन् अंशे अनेके दोषाः सहैव शोधयितुं शक्यन्ते।',
        'इच्छा चेत् "टिप्पणी (ऐच्छिकी)" इत्यत्र आकरः कारणं वा लिख्यताम्।',
        '"GitHub द्वारा प्रेष्यताम्" इति गुण्डिका नुद्यताम्। संशोधनेन पूरितं GitHub पृष्ठं नूतने पत्रके उद्घटते।',
        'तत्र आवश्यकं चेत् प्रविश्य "Create" इति नुद्यताम्। तदानीमेव संशोधनं प्रेषितं भवति।',
      ] },
      { h: 'पाठभेदयोजनम्', p: [
        'पाठस्य अन्ते "शोधनविकल्पाः" इत्यत्र "पाठभेदः, शोधनस्थितिः, दोषसूचना" इति नुद्यताम्। "पाठभेदं तस्य आकरेण सह योजयतु" इति चित्वा मूलपाठे यस्य स्थाने पाठभेदः अस्ति सः पाठः, पाठभेदः, तस्य आकरः (संस्करणं पृष्ठसङ्ख्या च, मातृका वा) च लिख्यताम्। पाठभेदः आकरेण सह भागस्य अधः दृश्यते; मूलपाठः न परिवर्तते।',
      ] },
      { h: 'शोधनस्थितिः', p: [
        'प्रत्येकः भागः "अशोधितम्", "एकवारं शोधितम्", "पुनः परीक्षितम् (प्रमाणितम्)" इति तिसृषु स्थितिषु अन्यतमस्यां भवति। मुद्रितसंस्करणेन सह सावधानं तुलयित्वा भागं पठित्वा "अस्य भागस्य शोधनस्थितिं निर्दिशतु" इति चीयताम्। प्रत्येकस्य ग्रन्थस्य प्रथमपृष्ठे स्थित्यनुसारं भागाः द्रष्टुं शक्यन्ते; तेन किम् अद्यापि पठनीयम् इति ज्ञायते।',
      ] },
      { h: 'दोषसूचना', p: [
        'शुद्धपाठविषये निश्चयः नास्ति चेत्, "दोषं केवलं सूचयतु" इति चित्वा समस्या वर्ण्यताम्। सम्पादकः तां परीक्षिष्यते।',
      ] },
      { h: 'अनन्तरं किं भवति', ul: [
        'भवतः संशोधनं सम्पादकं प्रति "pull request" रूपेण गच्छति। सम्पादकः तत् परीक्ष्य स्वीकरोति चेत् कतिपयनिमेषेषु जालस्थाने दृश्यते।',
        'एतत् उद्घटिते GitHub पृष्ठे द्रष्टुं शक्यते; GitHub च भवन्तं सूचयति।',
        'संशोधने स्वीकृते सति भागस्य "शोधनविकल्पाः" इत्यत्र "संशोधकाः:" इत्यस्य पार्श्वे भवतः GitHub-नाम दृश्यते।',
      ] },
      { h: 'चर्चाः परिवर्तनेतिहासः च', ul: [
        '"अस्य भागस्य चर्चाः (GitHub)" इत्यत्र अस्य भागस्य विषये प्रश्नाः दृश्यन्ते; "नूतनां चर्चाम् आरभताम्" इत्यनेन नूतना चर्चा आरभ्यते।',
        '"परिवर्तनेतिहासः" इत्यत्र जालस्थानद्वारा कृतानि सर्वाणि संशोधनानि, केन कदा कृतानि इत्यनेन सह, दृश्यन्ते। "इदं परिवर्तनं निवर्तयितुं प्रस्तावयतु" इत्यनेन संशोधनस्य निवर्तनाय प्रपत्रं पूर्यते।',
      ] },
      { h: 'बृहत्परिवर्तनानि', p: [
        'सम्पूर्णभागस्य, तस्य स्थानस्य, अंशानां वा परिवर्तनाय, नूतनभागस्य ग्रन्थस्य वा योजनाय मुख्यसूच्यां "योगदानम्" इति पूर्णं प्रपत्रम् उपयुज्यताम्।',
      ] },
    ],
  },
  {
    lang: 'hi',
    name: 'हिन्दी',
    title: 'ग्रंथों में सुधार करने की मार्गदर्शिका',
    intro: [
      'तर्ककोष में कोई भी व्यक्ति गलती सुधार सकता है। इसके लिए केवल एक निःशुल्क GitHub खाता चाहिए। GitHub वह वेबसाइट है जहाँ तर्ककोष के ग्रंथ रखे जाते हैं।',
    ],
    sections: [
      { h: 'शुरू करने से पहले (केवल एक बार)', ul: [
        'github.com/signup पर अपने ईमेल पते और पासवर्ड से निःशुल्क खाता बनाइए। GitHub आपके ईमेल पर एक कोड भेजता है; उससे खाते की पुष्टि कीजिए।',
        'आपके सुधारों के साथ आपका GitHub उपयोगकर्ता-नाम सबको दिखाई देता है।',
        'वेबसाइट की भाषा "विन्यासाः" (सेटिंग्स) में संस्कृत, कन्नड़ या अंग्रेज़ी चुनी जा सकती है। नीचे बटनों के नाम संस्कृत में वैसे ही दिए गए हैं जैसे वेबसाइट पर दिखते हैं।',
      ] },
      { h: 'अशुद्ध पाठ सुधारना', ol: [
        'वह अंश खोलिए जिसमें गलती है। पाठ के अंत में "शोधनविकल्पाः" के अंदर हर भाग के लिए "… संशोध्यताम्" बटन है; जिस भाग में गलती है, उसका बटन दबाइए। अगर पहले पाठ में गलत शब्दों को चुन लें, तो लिखने का स्थान वहीं पहुँच जाता है।',
        'उस भाग का पूरा पाठ लिखने के बक्से में खुलता है। जहाँ गलती है केवल वहीं बदलिए, बाकी सब वैसा ही रहने दीजिए। आप देवनागरी या कन्नड़ लिपि में लिख सकते हैं। एक भाग की कई गलतियाँ एक साथ सुधारी जा सकती हैं।',
        'चाहें तो "टिप्पणी (ऐच्छिकी)" में स्रोत या कारण लिखिए।',
        '"GitHub द्वारा प्रेष्यताम्" दबाइए। आपके सुधार से भरा GitHub का पृष्ठ नए टैब में खुलता है।',
        'माँगे तो वहाँ साइन-इन कीजिए, फिर "Create" दबाइए। सुधार तभी भेजा जाता है।',
      ] },
      { h: 'पाठभेद जोड़ना', p: [
        'पाठ के अंत में "शोधनविकल्पाः" के अंदर "पाठभेदः, शोधनस्थितिः, दोषसूचना" कड़ी दबाइए और "पाठभेदं तस्य आकरेण सह योजयतु" चुनिए। मूल पाठ का वह अंश जिसकी जगह पाठभेद है, दूसरा पाठ और उसका स्रोत (संस्करण और पृष्ठ, या पांडुलिपि) लिखिए। पाठभेद अपने स्रोत के साथ अंश के नीचे दिखता है; मूल पाठ नहीं बदलता।',
      ] },
      { h: 'शोधन-स्थिति', p: [
        'हर अंश तीन में से एक स्थिति में होता है: "अशोधितम्" (अभी जाँचा नहीं गया), "एकवारं शोधितम्" (एक बार जाँचा गया) और "पुनः परीक्षितम् (प्रमाणितम्)" (दोबारा जाँचा गया)। किसी मुद्रित संस्करण से ध्यान से मिलाने के बाद "अस्य भागस्य शोधनस्थितिं निर्दिशतु" चुनिए। हर ग्रंथ के पहले पृष्ठ पर स्थिति के अनुसार अंशों की सूची देखी जा सकती है, जिससे पता चलता है कि क्या अभी पढ़ना बाकी है।',
      ] },
      { h: 'गलती की सूचना', p: [
        'अगर सही पाठ के बारे में आप निश्चित नहीं हैं, तो "दोषं केवलं सूचयतु" चुनकर समस्या लिखिए। संपादक उसे देखेंगे।',
      ] },
      { h: 'इसके बाद क्या होता है', ul: [
        'आपका सुधार संपादक के पास "pull request" के रूप में पहुँचता है। संपादक के स्वीकार करने पर वह कुछ ही मिनटों में वेबसाइट पर दिखता है।',
        'खुले हुए GitHub पृष्ठ पर इसे देखा जा सकता है, और GitHub आपको सूचना भी देता है।',
        'स्वीकार होने पर अंश के "शोधनविकल्पाः" में "संशोधकाः:" के आगे आपका GitHub नाम दिखता है।',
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
      'ತರ್ಕಕೋಷದಲ್ಲಿ ಯಾರು ಬೇಕಾದರೂ ತಪ್ಪನ್ನು ತಿದ್ದಬಹುದು. ಇದಕ್ಕೆ ಉಚಿತ GitHub ಖಾತೆಯೊಂದೇ ಸಾಕು. ತರ್ಕಕೋಷದ ಗ್ರಂಥಗಳನ್ನು ಇಡುವ ಜಾಲತಾಣವೇ GitHub.',
    ],
    sections: [
      { h: 'ಮೊದಲು (ಒಮ್ಮೆ ಮಾತ್ರ)', ul: [
        'github.com/signup ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ಈಮೇಲ್ ವಿಳಾಸ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್‌ನಿಂದ ಉಚಿತ ಖಾತೆ ತೆರೆಯಿರಿ. GitHub ನಿಮ್ಮ ಈಮೇಲ್‌ಗೆ ಒಂದು ಕೋಡ್ ಕಳುಹಿಸುತ್ತದೆ; ಅದರಿಂದ ಖಾತೆಯನ್ನು ದೃಢೀಕರಿಸಿ.',
        'ನೀವು ಮಾಡಿದ ತಿದ್ದುಪಡಿಗಳ ಪಕ್ಕದಲ್ಲಿ ನಿಮ್ಮ GitHub ಬಳಕೆದಾರ ಹೆಸರು ಎಲ್ಲರಿಗೂ ಕಾಣುತ್ತದೆ.',
        'ಪರದೆಯ ಭಾಷೆಯನ್ನು "ಆಯ್ಕೆಗಳು" ಎಂಬಲ್ಲಿ ಕನ್ನಡ, ಸಂಸ್ಕೃತ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಿಸಬಹುದು. ಕೆಳಗಿನ ಬಟನ್‌ಗಳ ಹೆಸರುಗಳು ಕನ್ನಡ ಪರದೆಯಲ್ಲಿರುವಂತೆಯೇ ಇವೆ.',
      ] },
      { h: 'ಅಶುದ್ಧ ಪಾಠವನ್ನು ತಿದ್ದುವುದು', ol: [
        'ತಪ್ಪು ಇರುವ ಭಾಗವನ್ನು ತೆರೆಯಿರಿ. ಪಾಠದ ಕೊನೆಯಲ್ಲಿರುವ "ತಿದ್ದುಪಡಿ ಆಯ್ಕೆಗಳು" ಒಳಗೆ ಪ್ರತಿ ಅಂಶಕ್ಕೂ "… ತಿದ್ದಿ" ಬಟನ್ ಇದೆ; ತಪ್ಪಿರುವ ಅಂಶದ ಬಟನ್ ಒತ್ತಿ. ಮೊದಲೇ ಪಾಠದಲ್ಲಿ ತಪ್ಪು ಪದಗಳನ್ನು ಆಯ್ದುಕೊಂಡರೆ ಕರ್ಸರ್ ಅಲ್ಲಿಗೇ ಹೋಗುತ್ತದೆ.',
        'ಆ ಅಂಶದ ಪೂರ್ತಿ ಪಾಠ ಬರೆಯುವ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ತೆರೆಯುತ್ತದೆ. ತಪ್ಪಿರುವಲ್ಲಿ ಮಾತ್ರ ಬದಲಿಸಿ, ಉಳಿದದ್ದನ್ನು ಹಾಗೆಯೇ ಬಿಡಿ. ದೇವನಾಗರಿ ಅಥವಾ ಕನ್ನಡ ಲಿಪಿಯಲ್ಲಿ ಬರೆಯಬಹುದು. ಒಂದೇ ಅಂಶದ ಹಲವು ತಪ್ಪುಗಳನ್ನು ಒಟ್ಟಿಗೆ ತಿದ್ದಬಹುದು.',
        'ಬೇಕಿದ್ದರೆ "ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)" ಎಂಬಲ್ಲಿ ಆಕರ ಅಥವಾ ಕಾರಣವನ್ನು ಬರೆಯಿರಿ.',
        '"GitHub ಮೂಲಕ ಕಳುಹಿಸಿ" ಒತ್ತಿ. ನಿಮ್ಮ ತಿದ್ದುಪಡಿ ತುಂಬಿದ GitHub ಪುಟ ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ.',
        'ಕೇಳಿದರೆ ಅಲ್ಲಿ ಸೈನ್-ಇನ್ ಆಗಿ, ಬಳಿಕ "Create" ಒತ್ತಿ. ಆಗ ಮಾತ್ರ ತಿದ್ದುಪಡಿ ಕಳುಹಿಸಿದಂತಾಗುತ್ತದೆ.',
      ] },
      { h: 'ಪಾಠಭೇದ ಸೇರಿಸುವುದು', p: [
        'ಪಾಠದ ಕೊನೆಯಲ್ಲಿರುವ "ತಿದ್ದುಪಡಿ ಆಯ್ಕೆಗಳು" ಒಳಗೆ "ಪಾಠಭೇದ, ಶೋಧನ ಸ್ಥಿತಿ, ದೋಷದ ಸೂಚನೆ" ಕೊಂಡಿಯನ್ನು ಒತ್ತಿ, "ಪಾಠಭೇದವನ್ನು ಅದರ ಆಕರದೊಂದಿಗೆ ಸೇರಿಸಿ" ಆಯ್ಕೆಮಾಡಿ. ಮೂಲಪಾಠದಲ್ಲಿ ಪಾಠಭೇದ ಇರುವ ಭಾಗ, ಪಾಠಭೇದ ಮತ್ತು ಅದರ ಆಕರ (ಆವೃತ್ತಿ ಮತ್ತು ಪುಟ, ಅಥವಾ ಹಸ್ತಪ್ರತಿ) ಬರೆಯಿರಿ. ಪಾಠಭೇದ ಅದರ ಆಕರದೊಂದಿಗೆ ಭಾಗದ ಕೆಳಗೆ ಕಾಣುತ್ತದೆ; ಮೂಲಪಾಠ ಬದಲಾಗುವುದಿಲ್ಲ.',
      ] },
      { h: 'ಶೋಧನ ಸ್ಥಿತಿ', p: [
        'ಪ್ರತಿ ಭಾಗವೂ "ಇನ್ನೂ ಶೋಧಿಸಿಲ್ಲ", "ಒಮ್ಮೆ ಶೋಧಿಸಲಾಗಿದೆ", "ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ (ಪ್ರಮಾಣಿತ)" ಎಂಬ ಮೂರರಲ್ಲಿ ಒಂದು ಸ್ಥಿತಿಯಲ್ಲಿರುತ್ತದೆ. ಮುದ್ರಿತ ಆವೃತ್ತಿಯೊಂದಿಗೆ ಎಚ್ಚರಿಕೆಯಿಂದ ಹೋಲಿಸಿ ಓದಿದ ಮೇಲೆ "ಈ ಭಾಗದ ಶೋಧನ ಸ್ಥಿತಿಯನ್ನು ಗುರುತಿಸಿ" ಆಯ್ಕೆಮಾಡಿ. ಪ್ರತಿ ಗ್ರಂಥದ ಮೊದಲ ಪುಟದಲ್ಲಿ ಸ್ಥಿತಿಯ ಪ್ರಕಾರ ಭಾಗಗಳ ಪಟ್ಟಿಯನ್ನು ನೋಡಬಹುದು; ಇನ್ನೂ ಏನನ್ನು ಓದಬೇಕು ಎಂಬುದು ಅದರಿಂದ ತಿಳಿಯುತ್ತದೆ.',
      ] },
      { h: 'ದೋಷದ ಸೂಚನೆ', p: [
        'ಸರಿಯಾದ ಪಾಠ ಯಾವುದು ಎಂದು ಖಚಿತವಿಲ್ಲದಿದ್ದರೆ "ದೋಷವನ್ನು ಮಾತ್ರ ತಿಳಿಸಿ" ಆಯ್ಕೆಮಾಡಿ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ. ಸಂಪಾದಕರು ಅದನ್ನು ನೋಡುತ್ತಾರೆ.',
      ] },
      { h: 'ಬಳಿಕ ಏನಾಗುತ್ತದೆ', ul: [
        'ನಿಮ್ಮ ತಿದ್ದುಪಡಿ ಸಂಪಾದಕರಿಗೆ ಪುಲ್ ವಿನಂತಿಯಾಗಿ (pull request) ಹೋಗುತ್ತದೆ. ಅವರು ನೋಡಿ ಒಪ್ಪಿದ ಮೇಲೆ ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ಜಾಲತಾಣದಲ್ಲಿ ಕಾಣುತ್ತದೆ.',
        'ತೆರೆದ GitHub ಪುಟದಲ್ಲಿ ಇದನ್ನು ನೋಡಬಹುದು; GitHub ನಿಮಗೆ ಸೂಚನೆಯನ್ನೂ ಕಳುಹಿಸುತ್ತದೆ.',
        'ಸ್ವೀಕೃತವಾದ ಮೇಲೆ ಭಾಗದ "ತಿದ್ದುಪಡಿ ಆಯ್ಕೆಗಳು" ಒಳಗೆ "ತಿದ್ದಿದವರು:" ಎಂಬಲ್ಲಿ ನಿಮ್ಮ GitHub ಹೆಸರು ಕಾಣುತ್ತದೆ.',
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
      'Anyone can correct a mistake in Tarkakosha. All you need is a free GitHub account. GitHub is the website where the texts of Tarkakosha are kept.',
    ],
    sections: [
      { h: 'Before you begin (once only)', ul: [
        'Create a free account at github.com/signup with your email address and a password. GitHub sends a code to your email to confirm the account.',
        'Your GitHub user name is shown publicly next to the changes you make.',
        'Under "Settings" you can set the interface language to Sanskrit, Kannada or English. The button names below are as the English interface shows them.',
      ] },
      { h: 'Correct a wrong reading', ol: [
        'Open the passage. "Editing options" at the end of the text has a "Correct …" button for every part; press the one of the part that has the mistake. If you select the wrong words in the text first, the cursor goes straight to them.',
        'The whole text of that part opens in an edit box. Change only what is wrong and leave the rest as it is. You can type in Devanagari or Kannada script. Several mistakes in one part can be corrected together.',
        'If you like, write your source or reason under "Note (optional)".',
        'Press "Send through GitHub". GitHub opens in a new tab with your correction filled in.',
        'Sign in there if asked, then press "Create". Only then is the correction sent.',
      ] },
      { h: 'Add a variant reading', p: [
        'In "Editing options" at the end of the text, follow "Variant reading, proofreading status, report an error" and choose "Add a variant reading with its source". Write the part of the original text that has the variant, the other reading, and its source (edition and page, or manuscript). The reading is shown under the passage with its source; the main text does not change.',
      ] },
      { h: 'Proofreading status', p: [
        'Every passage is "Not yet proofread", "Proofread once" or "Checked again (verified)". After reading a passage carefully against a printed edition, choose "Set the proofreading status of this passage". On the first page of each text you can list the passages by status, to see what still needs reading.',
      ] },
      { h: 'Report an error', p: [
        'If you are not sure of the right reading, choose "Only report an error" and describe the problem. An editor will look at it.',
      ] },
      { h: 'What happens next', ul: [
        'Your correction reaches the editor as a pull request. Once the editor accepts it, it appears on the site within a few minutes.',
        'You can follow this on the GitHub page that opened, and GitHub notifies you.',
        'Once a change is applied, your GitHub name appears after "Corrected by:" in the passage\'s "Editing options".',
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
