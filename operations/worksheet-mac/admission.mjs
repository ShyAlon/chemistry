// Normalized admission contract. This module does not query a provider or assert
// that GitHub supplies any of these controls. Quota is not consent or a guarantee.
const integer=(value,min=0)=>Number.isSafeInteger(value)&&value>=min;
const known=value=>typeof value==='string'&&value.length>0;
const maxEvidenceAgeMs=30_000;
const denied=reason=>({allowed:false,reason});

export function admitWorksheetAttempt({job,consent,evidence,now}={}){
 if(!job||!consent||!evidence||!integer(now)||!known(job.id)||!known(job.ownerId)
  ||!integer(job.expiresAt,1)||job.expiresAt<=now||job.phase!=='claimed'
  ||consent.jobId!==job.id||consent.ownerId!==job.ownerId||consent.allowPaidOverage!==false
  ||!integer(consent.expiresAt,1)||consent.expiresAt<=now||!integer(consent.maxMilliCredits,1)
  ||!known(consent.accountId)||!known(consent.payerId)||!known(consent.modelId))return denied('credit-unverified');
 if(evidence.provider!=='github-copilot'||evidence.signedIn!==true
  ||evidence.accountId!==consent.accountId||evidence.payerId!==consent.payerId||evidence.modelId!==consent.modelId
  ||!integer(evidence.observedAt)||evidence.observedAt>now||now-evidence.observedAt>maxEvidenceAgeMs
  ||evidence.quotaKind!=='included-authoritative'||evidence.acquired!==true
  ||!integer(evidence.includedRemainingMilliCredits))return denied('credit-unverified');
 if(evidence.includedRemainingMilliCredits===0)return denied('credit-exhausted');
 if(evidence.paidOverageBlocked!==true||evidence.capKind!=='hard'||!integer(evidence.hardCapMilliCredits,1)
  ||evidence.hardCapMilliCredits>consent.maxMilliCredits)return denied('credit-unverified');
 if(evidence.includedRemainingMilliCredits<evidence.hardCapMilliCredits)return denied('credit-exhausted');
 return {allowed:true,maxMilliCredits:evidence.hardCapMilliCredits};
}
