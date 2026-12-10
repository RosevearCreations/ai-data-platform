import {JOURNEY_APPS} from "./build458-journey-policy";
import type {build452Site12Trace} from "./build452-site12-trace";
import type {build467FieldWeatherBoundary} from "./build467-field-weather-boundary";
import type {inspectBuild468} from "./build468-rosie-booking-parity";
import type {inspectBuild469} from "./build469-rosie-handover";
type Attempt={source_app:string;observed_outcome:string;release_sha:string;role_name:string;device_class:string};
export function build499JourneyAnalytics(attempts:readonly Attempt[],sources:{camp:ReturnType<typeof build452Site12Trace>|null;yw:ReturnType<typeof build467FieldWeatherBoundary>|null;booking:ReturnType<typeof inspectBuild468>|null;handover:ReturnType<typeof inspectBuild469>|null}){
 const apps=JOURNEY_APPS.map(app=>{
  const rows=attempts.filter(a=>a.source_app===app);
  const counts={demonstrated:rows.filter(a=>a.observed_outcome==="DEMONSTRATED").length,partial:rows.filter(a=>a.observed_outcome==="PARTIAL").length,failed:rows.filter(a=>a.observed_outcome==="FAILED").length,unverified:rows.filter(a=>a.observed_outcome==="UNVERIFIED").length};
  return {app,reportedAttempts:rows.length,...counts,releaseCount:new Set(rows.map(a=>a.release_sha)).size,deviceCount:new Set(rows.map(a=>a.device_class)).size,roleCount:new Set(rows.map(a=>a.role_name)).size,independentSuccessRate:null,bookingConversionRate:null,customerSatisfaction:null};
 });
 const {camp,yw,booking,handover}=sources;
 const metrics=[
 {app:"ICAMP",label:"Site 12 journeys",count:camp?.journeyCount??null,scope:"Site 12 only"},
 {app:"ICAMP",label:"Partial journeys",count:camp?.partialJourneyCount??null,scope:"Site 12 only"},
 {app:"ICAMP",label:"Reported maintenance resolutions",count:camp?camp.journeys.filter(j=>j.maintenanceState==="REPORTED_RESOLVED").length:null,scope:"Site 12 only"},
 {app:"YARD_WORKERS",label:"Weather delay cases",count:yw?.weatherDelays??null,scope:"Field weather/dispatch receipts"},
 {app:"YARD_WORKERS",label:"Active no-work holds",count:yw?.activeNoWorkHolds??null,scope:"Field weather/dispatch receipts"},
 {app:"ROSIE_DAZZLERS",label:"Booking comparison cases",count:booking?.caseCount??null,scope:"Booking parity receipts"},
 {app:"ROSIE_DAZZLERS",label:"Double booking risk cases",count:booking?.sourceReportedDoubleBookingRisks??null,scope:"Booking parity receipts"},
 {app:"ROSIE_DAZZLERS",label:"Reported customer acknowledgements",count:handover?.sourceReportedCustomerAcks??null,scope:"Job handover receipts"},
 {app:"ROSIE_DAZZLERS",label:"Open return visits",count:handover?.openReturnVisits??null,scope:"Job handover receipts"},
 {app:"DEVIL_N_DOVE",label:"Commercial journey feed",count:null,scope:"Not connected"}
 ];
 return {build:499,apps,metrics,independentCertification:false,actualCustomerConversionImported:false,customerDataMutated:false};
}
