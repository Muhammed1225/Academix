export const eventFilterOptions = {
  eventTypes: [
    'Hackathons',
    'Business Case Competitions',
    'Academic Competitions',
    'Informative Sessions',
    'Workshops',
    'Career Fairs',
    'Networking Events',
    'University Open Days',
    'Research Showcases',
    'Webinars',
    'Mentorship Sessions',
    'Debates',
    'Student Activities',
    'Scholarship Sessions',
  ],
  academicFields: [
    'Business',
    'Finance',
    'Economics',
    'Accounting',
    'Entrepreneurship',
    'Computer Science',
    'AI',
    'Engineering',
    'Law',
    'Medicine',
    'Natural Sciences',
    'Mathematics',
    'Social Sciences',
    'Arts & Humanities',
  ],
  educationLevels: [
    'High School',
    'Prospective University Students',
    'Undergraduate',
    "Master's",
    'PhD',
    'Recent Graduates',
  ],
  locationModes: ['Online', 'In-person', 'Hybrid'],
  registrationStatuses: ['Open', 'Closing Soon', 'Closed'],
  prices: ['Free', 'Paid'],
  organizers: [
    'Universities',
    'Companies',
    'Startups',
    'Student Organizations',
    'NGOs',
    'Government Institutions',
  ],
  participation: ['Individual', 'Team-Based', 'Team Formation Available'],
  benefits: [
    'Certificate Provided',
    'Prizes Available',
    'Prize Money',
    'Scholarships',
    'Travel/Accommodation Provided',
    'Networking Opportunities',
    'No Experience Required',
  ],
} as const;

export type EventFilterOption<Key extends keyof typeof eventFilterOptions> =
  (typeof eventFilterOptions)[Key][number];

export interface EventFilterMetadata {
  eventTypes: EventFilterOption<'eventTypes'>[];
  academicFields: EventFilterOption<'academicFields'>[];
  educationLevels: EventFilterOption<'educationLevels'>[];
  country: string;
  city: string;
  university: string;
  locationMode: EventFilterOption<'locationModes'>;
  eventDate: string;
  registrationStatus: EventFilterOption<'registrationStatuses'>;
  price: EventFilterOption<'prices'>;
  organizer: EventFilterOption<'organizers'>;
  participation: EventFilterOption<'participation'>[];
  benefits: EventFilterOption<'benefits'>[];
}
