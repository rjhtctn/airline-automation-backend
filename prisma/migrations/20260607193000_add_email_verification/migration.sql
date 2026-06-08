ALTER TABLE `User`
  ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL;

UPDATE `User`
SET `emailVerifiedAt` = CURRENT_TIMESTAMP(3)
WHERE `emailVerifiedAt` IS NULL;
