export type ServiceDraft = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  priceLabel: string;
  priceEstimate: number | null;
  bookable: boolean;
  active: boolean;
  sortOrder: number;
};

export type HoursDraft = {
  weekday: number;
  isOpen: boolean;
  startMin: number;
  endMin: number;
  breakOn: boolean;
  breakStartMin: number;
  breakEndMin: number;
};
