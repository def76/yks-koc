import { StepDots } from "@/components/layout/StepDots";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useKocProgramiState } from "@/features/koc-programi/useKocProgramiState";
import { NetlerStep } from "@/features/koc-programi/NetlerStep";
import { SiralamaStep } from "@/features/koc-programi/SiralamaStep";
import { OncelikStep } from "@/features/koc-programi/OncelikStep";
import { ProgramStep } from "@/features/koc-programi/ProgramStep";
import { ModSecimEkrani } from "@/features/koc-programi/ModSecimEkrani";
import { ManuelProgramOlustur } from "@/features/koc-programi/ManuelProgramOlustur";

export default function KocProgramiPage() {
  usePageTitle("YKSPusulan | Akıllı Koç");
  const s = useKocProgramiState();

  // FAZ 6.3 — ProgramStep hem "akıllı" sihirbazın 4. adımında hem de manuel programın
  // kayıt sonrası görünümünde AYNI şekilde kullanılıyor (ortak ProgramAgaci/haftalikProgram,
  // bkz. useKocProgramiState.ts) — prop listesi tekrarlanmasın diye tek yerde toplanıyor,
  // sadece geri/yeniden başlat davranışı (bağlama göre anlamlı olan) parametre.
  function programStepEkrani(onBack: () => void, onRestart: () => void) {
    return (
      <ProgramStep
        isim={s.isim}
        track={s.track}
        dailyHours={s.dailyHours}
        setDailyHours={s.setDailyHours}
        programAdi={s.programAdi}
        setProgramAdi={s.setProgramAdi}
        examDateStr={s.examDateStr}
        examDateGecmiste={s.examDateGecmiste}
        programGenerated={s.programGenerated}
        setProgramGenerated={s.setProgramGenerated}
        haftalikProgram={s.haftalikProgram}
        onProgramOlustur={s.handleProgramOlustur}
        programOlusturmaHatasi={s.programOlusturmaHatasi}
        onGorevDurumDegistir={s.handleGorevDurumDegistir}
        onBugunuBitirdim={s.handleBugunuBitirdim}
        onBugunuYapamadim={s.handleBugunuYapamadim}
        gunAksiyonuSurüyor={s.gunAksiyonuSurüyor}
        onGorevTasi={s.handleGorevTasi}
        onGorevSil={s.handleGorevSil}
        onGorevEkle={s.handleGorevEkle}
        onGorevSuresiDuzenle={s.handleGorevSuresiDuzenle}
        gorevAksiyonuSurüyor={s.gorevAksiyonuSurüyor}
        plan={s.plan}
        konuOzeti={s.konuOzeti}
        uygunKonuKalmadiMi={s.uygunKonuKalmadiMi}
        dersKonuSecicileri={s.dersKonuSecicileri}
        priorityKeys={s.priorityKeys}
        weeklyDenemeSayisi={s.weeklyDenemeSayisi}
        weeklyDenemeSayisiHesaplanan={s.weeklyDenemeSayisiHesaplanan}
        denemeGerekce={s.denemeGerekce}
        onReduceDeneme={s.reduceDenemeSayisi}
        siraliUyari={s.siraliUyari}
        konuOrani={s.konuOrani}
        isYanlis={s.isYanlis}
        toggleYanlis={s.toggleYanlis}
        yanlisGorevleri={s.yanlisGorevleri}
        okulaGidiyor={s.okulaGidiyor}
        setOkulaGidiyor={s.setOkulaGidiyor}
        getStatus={s.getStatus}
        cycleStatus={s.cycleStatus}
        hasTargets={s.hasTargets}
        onBack={onBack}
        onRestart={onRestart}
        onProgramSil={s.handleProgramSil}
        programSiliniyor={s.programSiliniyor}
      />
    );
  }

  function akilliSihirbaziYenidenBaslat() {
    s.setProgramModu("akilli");
    s.setStep(1);
    s.setProgramGenerated(false);
  }

  return (
    <div>
      {s.programModu === "akilli" && <StepDots step={s.step} setStep={s.setStep} maxReached={s.maxReached} />}

      {s.programModu === "sec" && (
        <ModSecimEkrani girisYapilmisMi={s.isLoggedIn} onAkilli={s.secAkilliMod} onManuel={s.secManuelMod} />
      )}

      {s.programModu === "manuel" && !s.programGenerated && (
        <ManuelProgramOlustur
          gunler={s.manuelGunler}
          dersler={s.dersKonuSecicileri}
          onGorevEkle={s.manuelTaslagaGorevEkle}
          onGorevSil={s.manuelTaslaktanGorevSil}
          onKaydet={s.handleManuelProgramKaydet}
          programOlusturmaHatasi={s.programOlusturmaHatasi}
          onGeri={() => s.setProgramModu("sec")}
          kaydediliyor={s.manuelKaydediliyor}
          programAdi={s.programAdi}
          setProgramAdi={s.setProgramAdi}
        />
      )}

      {s.programModu === "manuel" && s.programGenerated && programStepEkrani(() => s.setProgramModu("sec"), akilliSihirbaziYenidenBaslat)}

      {s.programModu === "akilli" && (
        <>
          {s.step === 1 && (
            <NetlerStep
              track={s.track}
              setTrack={s.setTrack}
              aytSubjects={s.aytSubjects}
              tyt={s.tyt}
              setTyt={s.setTyt}
              ayt={s.ayt}
              setAyt={s.setAyt}
              tytTarget={s.tytTarget}
              setTytTarget={s.setTytTarget}
              aytTarget={s.aytTarget}
              setAytTarget={s.setAytTarget}
              allFilled={s.allFilled}
              netAktarimiAktif={s.netAktarimiAktif}
              setNetAktarimiAktif={s.setNetAktarimiAktif}
              onResetNetler={s.resetNetler}
              onNext={s.goNext}
              tytNet={s.tytNet}
              tytTotal={s.tytTotal}
              aytNet={s.aytNet}
              aytTotal={s.aytTotal}
              hedefBolum={s.hedefBolum}
              hedefUyari={s.hedefUyari}
              onSelectHedefBolum={s.applyHedefBolum}
            />
          )}

          {s.step === 2 && (
            <SiralamaStep
              hedefBolum={s.hedefBolum}
              hamPuan={s.hamPuan}
              obpKatkisi={s.obpKatkisi}
              yerlestirmePuani={s.yerlestirmePuani}
              approxRanking={s.approxRanking}
              approxYerlestirmeRanking={s.approxYerlestirmeRanking}
              approxTargetRanking={s.approxTargetRanking}
              approxTargetYerlestirmeRanking={s.approxTargetYerlestirmeRanking}
              havuz={s.havuz}
              hasTargets={s.hasTargets}
              tytNet={s.tytNet}
              tytTotal={s.tytTotal}
              aytNet={s.aytNet}
              aytTotal={s.aytTotal}
              diplomaNotuStr={s.diplomaNotuStr}
              setDiplomaNotuStr={s.setDiplomaNotuStr}
              dahaOnceYerlesti={s.dahaOnceYerlesti}
              setDahaOnceYerlesti={s.setDahaOnceYerlesti}
              onBack={() => s.setStep(1)}
              onNext={s.goNext}
            />
          )}

          {s.step === 3 && (
            <OncelikStep
              priority={s.priority}
              strong={s.strong}
              hasTargets={s.hasTargets}
              onBack={() => s.setStep(2)}
              onNext={s.goNext}
              dersler={s.planList}
              oncelikYolu={s.oncelikYolu}
              setOncelikYolu={s.setOncelikYolu}
              detayliDurumlar={s.detayliDurumlar}
              setDersDurumu={s.setDersDurumu}
              toggleEksikKonu={s.toggleEksikKonu}
            />
          )}

          {s.step === 4 && programStepEkrani(() => s.setStep(3), akilliSihirbaziYenidenBaslat)}
        </>
      )}
    </div>
  );
}
