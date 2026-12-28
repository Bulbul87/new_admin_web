/** Care needs assessment answers (BookingContext + persisted on Booking). */

export type CareNeedsFieldKind =
  | 'checkbox'
  | 'radio'
  | 'yesNo'
  | 'yesNoDontKnow'
  | 'yesNoDontKnowRows'
  | 'dropdownMulti'
  | 'milesSlider'
  | 'pills'
  | 'text'
  | 'address'
  | 'uploadStub'
  | 'remarks'
  | 'sectionHeading'
  | 'sectionBreak'
  /** Read-only info box (label = text). */
  | 'note'
  /** Checkbox statement; answer stored as `single[id] = 'Yes'`. */
  | 'acknowledgement';

export type CareNeedsFieldDef = {
  id: string;
  kind: CareNeedsFieldKind;
  label: string;
  hint?: string;
  options?: string[];
  /** Two-column checkbox grid (Figma companionship / bathing). */
  columns?: 1 | 2;
  /** Placeholder for text / address / remarks. */
  placeholder?: string;
  /** When this checkbox option is selected, show a nested text input. */
  expandTextFor?: string;
  expandTextId?: string;
  expandPlaceholder?: string;
  /** Selecting one of these clears all other multi selections. */
  exclusiveOptions?: string[];
  /** Miles slider bounds (defaults 1–100). */
  minMiles?: number;
  maxMiles?: number;
  /** Default miles when unanswered (defaults 20). */
  defaultMiles?: number;
  /** Fixed midpoint label under slider (defaults 50). */
  midMiles?: number;
  /** Miles slider: middle label shows the current value under the thumb (instead of `midMiles`). */
  showValueLabel?: boolean;
  /** Note: substring of `label` rendered bold. */
  noteEmphasis?: string;
  /** Must be answered before the service can be saved (acknowledgement ticked / address entered). */
  required?: boolean;
  /** Render only when another single/yesNo answer equals this value (e.g. preferred store Yes). */
  visibleWhen?: { fieldId: string; equals: string };
};

export type CareNeedsTemplate = {
  /** Match keys for selected sub-service display names (normalized). */
  matchKeys: string[];
  parentTitle: string;
  serviceTitle: string;
  intro?: string;
  /** Green subtitle note under service title (e.g. Light Meal Preparation). */
  serviceNote?: string;
  fields: CareNeedsFieldDef[];
};

export type CareNeedsStep = {
  stepKey: string;
  parentServiceId: string;
  parentServiceName: string;
  subServiceId: string;
  subServiceName: string;
  template: CareNeedsTemplate;
};

/** Per-step answers keyed by field id. */
export type CareNeedsStepAnswers = {
  multi?: Record<string, string[]>;
  single?: Record<string, string>;
  text?: Record<string, string>;
  /** Upload stub selected filename placeholder only. */
  uploadLabel?: string;
};

/** All assessment answers keyed by stepKey (`parentId::subId`). */
export type CareNeedsAssessmentAnswers = Record<string, CareNeedsStepAnswers>;

export type CareNeedsAssessmentNextRoute =
  | 'DateTimeSelection'
  | 'CarePlanSummaryReview'
  | 'WeeklyPlanScheduleCarePlan';
