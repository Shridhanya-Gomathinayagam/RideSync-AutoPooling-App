const formatRide = (rideDoc) => {
  const ride = rideDoc.toObject ? rideDoc.toObject() : { ...rideDoc };
  const availableSeats = Math.max(0, ride.totalSeats - ride.seatsBooked);
  const farePerPerson = ride.seatsBooked > 0 ? Number((ride.totalFare / ride.seatsBooked).toFixed(2)) : ride.totalFare;
  const effectiveStatus =
    ride.status === 'OPEN' && availableSeats === 0 ? 'FULL' : ride.status;

  return {
    ...ride,
    status: effectiveStatus,
    availableSeats,
    farePerPerson,
  };
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { formatRide, escapeRegex };
