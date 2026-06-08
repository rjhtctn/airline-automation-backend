module.exports = {
  flight: {
    SCHEDULED: "SCHEDULED",
    DELAYED: "DELAYED",
    CANCELLED: "CANCELLED",
    COMPLETED: "COMPLETED",
  },
  reservation: {
    PENDING: "PENDING",
    PAID: "PAID",
    CANCELLED: "CANCELLED",
    EXPIRED: "EXPIRED",
  },
  ticket: {
    ACTIVE: "ACTIVE",
    CANCELLED: "CANCELLED",
    USED: "USED",
    REFUNDED: "REFUNDED",
  },
  payment: {
    PENDING: "PENDING",
    SUCCESSFUL: "SUCCESSFUL",
    FAILED: "FAILED",
    REFUNDED: "REFUNDED",
  },
  seat: {
    AVAILABLE: "AVAILABLE",
    LOCKED: "LOCKED",
    OCCUPIED: "OCCUPIED",
  },
};
