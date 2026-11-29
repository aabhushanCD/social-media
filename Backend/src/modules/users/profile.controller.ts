import { UnauthorizedError } from "../../shared/errors/app-error.js";
import { assertObjectId } from "../../shared/validation/object-id.js";

export const createProfileController = ({ profileService }) => {
  const getUserId = (req) => {
    if (!req.userId) {
      throw new UnauthorizedError();
    }
    return req.userId;
  };

  return {
    async getUserProfile(req, res) {
      const Id = assertObjectId(req.params.Id, "user id");
      const result = await profileService.getUserProfile(getUserId(req), Id);

      return res.status(200).json({
        success: true,
        ...result,
      });
    },

    async updateProfile(req, res) {
      const user = await profileService.updateProfile({
        userId: getUserId(req),
        name: req.body.name,
        bio: req.body.bio,
        phoneNumber: req.body.phoneNumber,
        address: req.body.address,
        file: req.file,
      });

      return res.status(200).json({
        success: true,
        message: "Profile Update Successfully",
        user,
      });
    },
  };
};
