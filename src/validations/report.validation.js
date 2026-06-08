const { z, optionalDateString } = require("./common.validation");

const rangeQuery = z.object({
  query: z.object({
    startDate: optionalDateString,
    endDate: optionalDateString,
  }),
});

module.exports = {
  rangeQuery,
};
