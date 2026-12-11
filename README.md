# Idle_Clicker
OHJELMISTOPROJEKTIN SUUNNITELMA
Projektin nimi:  Idle clicker
Päivämäärä: 4.12.26
Versionumero: 0.0.0
Laatija(t): Kasper, Lenni, Mico
Lue Editissä jos haluat saada selvää.

1.	Yhteenveto ja Esittely
Idle fantasia ”Cookie clicker” tyylinen sivusto peli, jossa käyttäjä saa rahaa painamalla esinettä. Käyttäjä voi ostaa rahallaan päivityksiä, joitten avulla hän voi saada enemmän rahaa. 


1.1.	Projektin kuvaus
Idle ”Cookie clicker” tyylinen sivusto peli, jossa käyttäjä saa rahaa painamalla esinettä. Käyttäjä voi ostaa rahallaan päivityksiä, päivityksiin kuuluu:

•	AutoClicker (jokainen päivitys lisää yhden automaattisen painajan, joka klikkaa palloa kerran sekunnissa hiirestä riippumatta; MoreClickValue, Crit ja rahabonus vaikuttavat sen tuloihin),

•	MoreClickValue (lisää painamisesta saatua rahaa +5 +5 %),

•	CritValue (kriittiset osumat tuplaavat saadun rahan. Päivitys lisää niiden mahdollisuutta 2,5 %. Crit-rakennus käyttää animoitua CritLantern-tekstuuria.)

•	WeakPoints (5 sekunnin välein ilmestyy ceil(tasot / 2) pistettä: tasot 1–5 tuottavat 1, 1, 2, 2, 3 pistettä. Palkkio on 15 kolikkoa + 150 % normaalista klikkauspalkkiosta; jokainen WeakPoints-taso lisää siihen 10 kolikkoa ja 10 % peruspalkkiosta. MoreClickValue kasvattaa klikkauspalkkiota ja Crit voi tuplata koko palkinnon. Piste katoaa 3 sekunnin kuluttua.)

•	KiehkuraPoints. päivitys luo kiehkuroita, joita käyttäjän pitää seurata hiirellään saadakseen palkinnon muistuttaa peliä "Osu". päivitys toimii luomalla useita painettavia palloja, jotka ovat kiinni toisissaan satunnaisessa kulmassa. kaikki ensimmäisen pallon jälkeen ilmestyvät pallot tulevat edellisestä pallosta satunnaisessa 0–100 asteen kulmassa. palloja on 6. pallot lasketaan painetuksi, jos käyttäjä pitää hiirtään pohjassa. pallo ei lasketa painetuksi, ellei sen edellistä palloa ole painettu. saatava palkinto on +60 + 3x yleinen tulo sekä 6 s kestävä 25 % raha bonus kaikkiin saatuihin tuloihin. jokainen päivitys lisää raha bonuksen kestoa 0,25 s palkinto kertoina + 25 %.

•	jotain lisää olen avoin ideoille.

Sivusto voi sisältää Pistetaulukon joka näyttää maailman ja oman maan korkeimmat pisteet.

1.2. Projektin tavoitteet
Projekti on toimiva 18.12 mennessä.
1.3. Sidosryhmät
•	Koulu, opettaja ja tiimi

1.4.Vaatimukset.
•	Sivusto toimii virheetömästi.
•	Projekti kuvaus on täytetty.

