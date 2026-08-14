// ground-truth.js — the human-labeled "correct answers" for emails in sample.docx.
// This is what we measure our tool against. Built by hand, by judgment.
// true  = this IS personal PII (should be redacted)
// false = this is NOT PII (role inbox / company desk — should be kept)
export const emailGroundTruth = {
  "cs.connect@kshinternational.com": false,        // role: company secretary desk
  "ksh.ipo@nuvama.com": false,                     // role: IPO desk
  "kshinternational.ipo@in.mpms.mufg.com": false,  // role: IPO desk
  "customerservice.mb@nuvama.com": false,          // role: customer service
  "Sarthak.malvadkar@kshinterantional.com": true,  // person
  "prakash.boricha@nuvama.com": true,              // person
  "sheetal.parab@nuvama.com": true,                // person
  "siddharth.jadhav@hdfcbank.com": true,           // person
  "sachin.gawade@hdfcbank.com": true,              // person
  "eric.bacha@hdfcbank.com": true,                 // person
  "tushar.gavankar@hdfcbank.com": true,            // person
  "pravin.teli2@hdfcbank.com": true,               // person
  "parag.pansare@kirtanepandit.com": true,         // person
  "hitesh.ramani@citi.com": true,                  // person
  "sharmila.joshi@indusind.com": true,             // person
  "cherag.gyara@icicibank.com": true,              // person
  "manisha.shukla@hdfcbank.com": true,             // person
  "rm6.ifbpune@sbi.co.in": false,                  // role: Relationship Manager desk 6
  "anand.soni@bajajfinserv.in": true,              // person
  "ksh@icicisecurities.com": false,                // role: company code desk
  "customercare@icicisecurities.com": false,       // role
  "ipo@trilegal.com": false,                       // role
  "Ipocmg@icicibank.com": false,                   // role: IPO CMG desk
  "hingnetare@gmail.com": true,                    // person (surname, personal gmail)
  "pro@eximbankindia.in": false,                   // role: Public Relations Officer
  "ashishmp@federalbank.co.in": true,              // person (name mashed, no dot)
};
