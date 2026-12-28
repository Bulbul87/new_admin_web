import type { CareNeedsFieldDef, CareNeedsTemplate } from './careNeedsAssessmentTypes';
import {
  normTransportServiceKey,
  transportGroupId,
  transportSubNamesEquivalent,
} from '../utils/transportationServiceNameAliases';

const REMARKS_FIELD = {
  id: 'remarks',
  kind: 'remarks' as const,
  label: 'Remarks',
  hint: 'Any additional details...',
};



/** Normalize for fuzzy matching catalog names ↔ selected sub names. */
export function normalizeCareNeedsMatchKey(name: string): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DAYTIME_COMPANIONSHIP: CareNeedsTemplate = {
  matchKeys: ['daytime companionship'],
  parentTitle: 'Companionship',
  serviceTitle: 'Daytime Companionship',
  fields: [
    {
      id: 'activitiesNeeded',
      kind: 'checkbox',
      label: 'Activities Needed (Select all that apply)',
      columns: 2,
      options: [
        'Conversation',
        'Games',
        'Reading',
        'Walk',
        'Arts & Crafts',
        'Memory Activities',
        'Other Activities',
      ],
    },
    REMARKS_FIELD,
  ],
};

const OVERNIGHT_COMPANIONSHIP: CareNeedsTemplate = {
  matchKeys: ['overnight companionship'],
  parentTitle: 'Companionship',
  serviceTitle: 'Overnight Companionship',
  fields: [
    REMARKS_FIELD,
  ],
};

const BATHING: CareNeedsTemplate = {
  matchKeys: ['bathing'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Bathing',
  fields: [
    {
      id: 'typeOfCare',
      kind: 'checkbox',
      label: 'Type of care service (Select all that apply)',
      columns: 2,
      options: ['Shower', 'Bathtub', 'Sponge Bath', 'Other'],
    },
    {
      id: 'typeOfBathingService',
      kind: 'radio',
      label: 'Type of Bathing Service',
      options: [
        'Full Assistance (Physical Assist)',
        'Supervision (Stand By Assist)',
        'Other',
      ],
    },
    {
      id: 'bathroomSafety',
      kind: 'checkbox',
      label: 'Bathroom safety equipment available? (Select all that apply)',
      columns: 2,
      options: ['None', 'Grab Bars', 'Shower Chair', 'Non-Slip Mat'],
      exclusiveOptions: ['None'],
    },
    REMARKS_FIELD,
  ],
};

const DRESSING: CareNeedsTemplate = {
  matchKeys: ['dressing'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Dressing',
  fields: [
    {
      id: 'outfitSelectionProvided',
      kind: 'yesNo',
      label: 'Outfit selection provided?',
    },
    REMARKS_FIELD,
  ],
};

const GROOMING: CareNeedsTemplate = {
  matchKeys: ['grooming'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Grooming',
  fields: [
    {
      id: 'typeOfGrooming',
      kind: 'checkbox',
      label: 'Type of Grooming (Select all that apply)',
      columns: 2,
      options: [
        'Hair Care',
        'Oral Care',
        'Skin Care',
        'Makeup',
        'Nail Polish',
        'Other',
      ],
    },
    {
      id: 'groomingSuppliesAvailable',
      kind: 'yesNo',
      label: 'Grooming Supplies Available?',
    },
    REMARKS_FIELD,
  ],
};

const TOILETING: CareNeedsTemplate = {
  matchKeys: ['toileting', 'toiletting'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Toileting',
  fields: [
    {
      id: 'adultBriefs',
      kind: 'yesNoDontKnow',
      label: 'Senior Uses Adult Briefs?',
    },
    {
      id: 'catheterOrOstomy',
      kind: 'yesNoDontKnow',
      label: 'Does Senior have Catheter or Ostomy?',
    },
    {
      id: 'raisedToiletSeat',
      kind: 'yesNo',
      label: 'Raised Toilet Seat?',
    },
    REMARKS_FIELD,
  ],
};

const LIGHT_MEAL_PREPARATION: CareNeedsTemplate = {
  matchKeys: ['feeding assistance', 'meal preparation', 'light meal preparation'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Light Meal Preparation',
  serviceNote: 'Note: Meal Prep not offered',
  fields: [
    {
      id: 'preparedMeals',
      kind: 'yesNo',
      label: 'Will you have prepared meals?',
    },
    {
      id: 'difficultySwallowing',
      kind: 'yesNo',
      label: 'Does Senior have difficulty swallowing?',
    },
    REMARKS_FIELD,
  ],
};

const MEDICATION: CareNeedsTemplate = {
  matchKeys: ['medication administration', 'medication reminders'],
  parentTitle: 'Personal Care',
  serviceTitle: 'Medication Reminders',
  fields: [
    {
      id: 'pillOrganizer',
      kind: 'yesNo',
      label: 'Medications organized in a pill organizer?',
    },
    {
      id: 'medicationScheduleProvided',
      kind: 'yesNo',
      label: 'Medication schedule provided?',
    },
    {
      id: 'medicationNames',
      kind: 'text',
      label: 'Medication names (Optional)',
      placeholder: 'Names of Medicines',
    },
    REMARKS_FIELD,
  ],
};

const HOUSE_CLEANING: CareNeedsTemplate = {
  matchKeys: ['house cleaning', 'deep cleaning'],
  parentTitle: 'Housekeeping',
  serviceTitle: 'House Cleaning',
  serviceNote: 'Note: Deep Cleaning not offered',
  fields: [
    {
      id: 'dusting',
      kind: 'yesNo',
      label: 'Dusting?',
    },
    {
      id: 'vacuuming',
      kind: 'yesNo',
      label: 'Vacuuming?',
    },
    {
      id: 'mopping',
      kind: 'yesNo',
      label: 'Mopping?',
    },
    {
      id: 'cleaningSuppliesInHouse',
      kind: 'yesNo',
      label: 'Are Cleaning Supplies in-house?',
    },
    REMARKS_FIELD,
  ],
};

const LAUNDRY: CareNeedsTemplate = {
  matchKeys: ['laundry'],
  parentTitle: 'Housekeeping',
  serviceTitle: 'Laundry',
  fields: [
    REMARKS_FIELD,
  ],
};

const DISHWASHING: CareNeedsTemplate = {
  matchKeys: ['dishwashing'],
  parentTitle: 'Housekeeping',
  serviceTitle: 'Dishwashing',
  fields: [
    {
      id: 'dishwasherAvailable',
      kind: 'yesNo',
      label: 'Is there a dishwasher available in-house?',
    },
    {
      id: 'dryAndOrganize',
      kind: 'yesNo',
      label: 'Will dishes need to be dried and organized',
    },
    {
      id: 'kitchenCleanup',
      kind: 'yesNo',
      label: 'Is kitchen cleanup also expected (countertops, stove, sink)?',
    },
    REMARKS_FIELD,
  ],
};

/** Transportation ride-share model: caregiver pays upfront, client reimburses per mile. */
const TRANSPORT_REIMBURSEMENT_RATE = '$10 per mile';
const TRANSPORT_MAX_MILES = 25;

function transportReimbursementNote(id: string): CareNeedsFieldDef {
  return {
    id,
    kind: 'note',
    label: `Note: The transportation cost will be reimbursed to the Caregiver at a rate of ${TRANSPORT_REIMBURSEMENT_RATE}. The Caregiver will pay the ride-share fare upfront.`,
    noteEmphasis: TRANSPORT_REIMBURSEMENT_RATE,
  };
}

function transportDistanceField(
  id: string,
  label: string,
  visibleWhen?: CareNeedsFieldDef['visibleWhen'],
): CareNeedsFieldDef {
  return {
    id,
    kind: 'milesSlider',
    label,
    minMiles: 1,
    maxMiles: TRANSPORT_MAX_MILES,
    defaultMiles: 20,
    showValueLabel: true,
    ...(visibleWhen ? { visibleWhen } : {}),
  };
}

const TRANSPORT_STAY_ACK: CareNeedsFieldDef = {
  id: 'staysWithSeniorAck',
  kind: 'acknowledgement',
  label:
    'I understand the care giver will stay with senior during the entire duration of the Service',
  required: true,
};

const DOCTOR_TRANSPORT: CareNeedsTemplate = {
  matchKeys: ['doctor visit', 'doctor visit transportation', 'doctor visit accompaniment'],
  parentTitle: 'Transportation',
  serviceTitle: 'Doctor Visit',
  fields: [
    {
      id: 'doctorAddress',
      kind: 'address',
      label: 'Address of Doctor',
      placeholder: 'Enter doctor office address',
      required: true,
    },
    transportDistanceField(
      'doctorDistanceMiles',
      "Distance of doctor office from senior's house",
    ),
    REMARKS_FIELD,
    transportReimbursementNote('doctorTransportNote'),
    TRANSPORT_STAY_ACK,
  ],
};

const LOCAL_ERRANDS: CareNeedsTemplate = {
  matchKeys: [
    'local errands',
    'grocery shopping',
    'grocery shopping transport and assistance',
    'grocery shopping transport assistance',
    'grocery shopping transport & assistance',
    'grocery shopping transportation and assistance',
    'pharmacy shopping',
    'pharmacy shopping transport and assistance',
    'pharmacy shopping transport assistance',
    'pharmacy shopping transport & assistance',
    'pharmacy shopping transportation and assistance',
  ],
  parentTitle: 'Transportation',
  serviceTitle: 'Local Errands',
  fields: [
    { id: 'grocerySection', kind: 'sectionHeading', label: 'Grocery Shopping' },
    {
      id: 'shoppingListReady',
      kind: 'yesNo',
      label: 'List Prepared?',
    },
    {
      id: 'preferredStore',
      kind: 'yesNo',
      label: 'Preferred Store?',
    },
    {
      id: 'preferredStoreAddress',
      kind: 'address',
      label: 'Add Store Location',
      placeholder: 'Enter store address',
      visibleWhen: { fieldId: 'preferredStore', equals: 'Yes' },
      required: true,
    },
    transportDistanceField(
      'preferredStoreDistanceMiles',
      "Distance of Grocery Store from Senior's House",
      { fieldId: 'preferredStore', equals: 'Yes' },
    ),
    transportReimbursementNote('groceryTransportNote'),
    { id: 'pharmacySection', kind: 'sectionHeading', label: 'Pharmacy Shopping' },
    {
      id: 'pharmacyAddress',
      kind: 'address',
      label: 'Address of Pharmacy Store',
      placeholder: 'Enter pharmacy address',
      required: true,
    },
    transportDistanceField(
      'pharmacyDistanceMiles',
      'Distance of Pharmacy store from the home?',
    ),
    transportReimbursementNote('pharmacyTransportNote'),
    { id: 'localErrandsAfterPharmacy', kind: 'sectionBreak', label: '' },
    REMARKS_FIELD,
    TRANSPORT_STAY_ACK,
  ],
};

const HARDWARE_SUPPORT: CareNeedsTemplate = {
  matchKeys: ['hardware device and connectivity', 'hardware, device and connectivity'],
  parentTitle: 'Technology Support',
  serviceTitle: 'Hardware, Device & Connectivity',
  fields: [
    {
      id: 'devices',
      kind: 'checkbox',
      label: 'What device needs assistance? (Select all that apply)',
      columns: 2,
      options: ['Phone', 'Tablet', 'Computer', 'TV', 'Wi-Fi/Router', 'Printer', 'Other'],
    },
    {
      id: 'issues',
      kind: 'checkbox',
      label: 'What is the issue? (Select all that apply)',
      columns: 1,
      options: [
        'Hardware Problem',
        'Internet Connectivity Problem',
        'New Device Setup',
        'Other',
      ],
    },
    REMARKS_FIELD,
  ],
};

const SOFTWARE_SUPPORT: CareNeedsTemplate = {
  matchKeys: ['software support'],
  parentTitle: 'Technology Support',
  serviceTitle: 'Software Support',
  fields: [
    {
      id: 'softwareOrApp',
      kind: 'text',
      label: 'Which software or app do you need help with?',
      placeholder: 'Zoom, Teams, Tax Software',
    },
    {
      id: 'softwareProblem',
      kind: 'text',
      label: 'What problem are you experiencing?',
      placeholder: 'Help with software installation',
    },
    {
      id: 'operatingSystem',
      kind: 'radio',
      label: 'What operating system does the device use?',
      options: ['Windows', 'Mac', 'iPhone', 'Android', 'Other', "I Don't Know"],
      columns: 2,
    },
    REMARKS_FIELD,
  ],
};

const DIGITAL_SKILLS: CareNeedsTemplate = {
  matchKeys: [
    'digital skills training and education',
    'digital skills training education',
  ],
  parentTitle: 'Technology Support',
  serviceTitle: 'Digital Skills Training & Education',
  fields: [
    {
      id: 'comfortLevel',
      kind: 'radio',
      label: 'What is your current comfort level with technology?',
      options: ['Beginner', 'Intermediate', 'Advanced'],
    },
    {
      id: 'toolsToLearn',
      kind: 'checkbox',
      label: 'What Technology or Tool would you like to learn? (Select all that apply)',
      columns: 2,
      options: [
        'Email',
        'Video Calls',
        'Online Banking',
        'Smartphone',
        'Social Media',
        'AI Tools',
        'Other',
      ],
    },
    REMARKS_FIELD,
  ],
};

const FALLBACK_TEMPLATE: CareNeedsTemplate = {
  matchKeys: [],
  parentTitle: 'Care Needs',
  serviceTitle: 'Additional details',
  intro: 'Please share any details that will help us tailor this service.',
  fields: [REMARKS_FIELD],
};

const CARE_NEEDS_TEMPLATE_BY_SERV_ID: Record<string, CareNeedsTemplate> = {
  S4A: DOCTOR_TRANSPORT,
  S4B: LOCAL_ERRANDS,
  S4C: LOCAL_ERRANDS,
};

function careNeedsTemplateMatchesKey(template: CareNeedsTemplate, key: string): boolean {
  if (!key) return false;
  return template.matchKeys.some(m => {
    const mk = normalizeCareNeedsMatchKey(m);
    return (
      mk === key ||
      key.includes(mk) ||
      mk.includes(key) ||
      transportSubNamesEquivalent(key, mk)
    );
  });
}

export const CARE_NEEDS_TEMPLATES: CareNeedsTemplate[] = [
  DAYTIME_COMPANIONSHIP,
  OVERNIGHT_COMPANIONSHIP,
  BATHING,
  DRESSING,
  GROOMING,
  TOILETING,
  LIGHT_MEAL_PREPARATION,
  MEDICATION,
  HOUSE_CLEANING,
  LAUNDRY,
  DISHWASHING,
  DOCTOR_TRANSPORT,
  LOCAL_ERRANDS,
  HARDWARE_SUPPORT,
  SOFTWARE_SUPPORT,
  DIGITAL_SKILLS,
];

export function findCareNeedsTemplate(
  subServiceName: string,
  servId?: string,
): CareNeedsTemplate {
  const trimmedName = subServiceName.trim();
  const servIdHit = servId ? CARE_NEEDS_TEMPLATE_BY_SERV_ID[servId] : undefined;
  if (servIdHit) {
    return {
      ...servIdHit,
      serviceTitle: trimmedName || servIdHit.serviceTitle,
    };
  }

  const key = normalizeCareNeedsMatchKey(subServiceName);
  const groupId = transportGroupId(subServiceName);
  const found =
    (groupId
      ? CARE_NEEDS_TEMPLATE_BY_SERV_ID[groupId]
      : undefined) ??
    CARE_NEEDS_TEMPLATES.find(t => careNeedsTemplateMatchesKey(t, key));

  if (found) {
    return {
      ...found,
      serviceTitle: trimmedName || found.serviceTitle,
    };
  }
  return {
    ...FALLBACK_TEMPLATE,
    parentTitle: 'Care Needs',
    serviceTitle: trimmedName || FALLBACK_TEMPLATE.serviceTitle,
  };
}

/** Resolve saved assessment remark keys across Transportation short vs legacy sub names. */
export function careNeedsSubNamesEquivalent(a: string, b: string): boolean {
  const na = normTransportServiceKey(a);
  const nb = normTransportServiceKey(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  return transportSubNamesEquivalent(a, b);
}
