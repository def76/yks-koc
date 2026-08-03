import { StepDots } from "@/components/layout/StepDots";
import { useKocProgramiState } from "@/features/koc-programi/useKocProgramiState";
import { NetlerStep } from "@/features/koc-programi/NetlerStep";
import { SiralamaStep } from "@/features/koc-programi/SiralamaStep";
import { OncelikStep } from "@/features/koc-programi/OncelikStep";
import { ProgramStep } from "@/features/koc-programi/ProgramStep";

export default function KocProgramiPage() {
  const s = useKocProgramiState();

  return (
    <div>
      <StepDots step={s.step} setStep={s.setStep} maxReached={s.maxReached} />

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

      {s.step === 4 && (
        <ProgramStep
          isim={s.isim}
          track={s.track}
          dailyHours={s.dailyHours}
          setDailyHours={s.setDailyHours}
          examDateStr={s.examDateStr}
          examDateGecmiste={s.examDateGecmiste}
          programGenerated={s.programGenerated}
          setProgramGenerated={s.setProgramGenerated}
          haftalikProgram={s.haftalikProgram}
          onProgramOlustur={s.handleProgramOlustur}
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
          onBack={() => s.setStep(3)}
          onRestart={() => {
            s.setStep(1);
            s.setProgramGenerated(false);
          }}
        />
      )}
    </div>
  );
}
