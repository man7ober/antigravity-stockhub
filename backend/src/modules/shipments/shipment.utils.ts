import { Shipment } from './shipment.model';

/**
 * Automatically generates the next unique tracking number in the format TRK1000xxx.
 * Follows existing warehouse tracking number conventions.
 */
export const generateTrackingNumber = async (): Promise<string> => {
  const shipments = await Shipment.find(
    { trackingNumber: { $regex: '^TRK\\d+$' } } as any,
    { trackingNumber: 1 }
  );

  let maxNum = 999999;
  for (const s of shipments) {
    if (s.trackingNumber) {
      const match = s.trackingNumber.match(/^TRK(\d+)$/);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `TRK${nextNum}`;
  while (await Shipment.exists({ trackingNumber: candidate } as any)) {
    nextNum++;
    candidate = `TRK${nextNum}`;
  }

  return candidate;
};
