import { User } from "../models/user.models.js";
import { ApiRespons } from "../utils/api-respons.js";
import { ApiErrors } from "../utils/api-errors.js";
import { asyncHandler } from "../utils/async-handler.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";

import {
  EmailVerificationMailgenContent,
  ForgotPasswordMailgenContent,
  sendEmail,
} from "../utils/mail.js";
import {
  forgotPasswordRedirectUrl,
  refreshTokenSecret,
} from "../config/dotenvConfig.js";

const generateAccessAndRefreshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiErrors(
      500,
      "something went wrong while generating access token"
    );
  }
};

const registerUser = asyncHandler(async (req, res, next) => {
  const { email, password, username, role } = req.body;

  const existedUser = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (existedUser) {
    throw new ApiErrors(409, "User with email or Username already exists", []);
  }

  const user = await User.create({
    email,
    password,
    username,
    isEmailVerified: false,
  });

  const { unHashToken, hasedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.emailVerificationToken = hasedToken;
  user.emailVeficationExpiry = tokenExpiry;

  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: EmailVerificationMailgenContent(
      user.username,
      `${req.protocol}://${req.get(
        "host"
      )}/api/v1/users/verify-email/${unHashToken}`
    ),
  });
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVeficationExpiry"
  );
  if (!createdUser) {
    throw new ApiErrors(500, "Something went wrong while register user");
  }

  return res
    .status(201)
    .json(
      new ApiRespons(
        200,
        { user: createdUser },
        "User registered successfully and verification email has been sent on your email"
      )
    );
});

const loginUserController = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  if (!email || !username) {
    throw new ApiErrors(400, "username or email is required");
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiErrors(400, "User does not exists");
  }

  const isPasswordOk = await user.isPasswordCorrect(password);

  if (!isPasswordOk) {
    throw new ApiErrors(400, "Invalid credentials");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVeficationExpiry"
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiRespons(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "User Loggin Successfully"
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: "",
      },
    },
    {
      new: true,
    }
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiRespons(200, {}, "User logout successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiRespons(200, req.user, "Current user fetched successfully"));
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { verificationToken } = req.params;

  if (!verificationToken) {
    throw new ApiErrors(400, "Email verification token is missing");
  }
  let hasedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hasedToken,
    emailVeficationExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new ApiErrors(400, "Token is invalid or expired");
  }

  user.emailVerificationToken = undefined;
  user.emailVeficationExpiry = undefined;

  user.isEmailVerified = true;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiRespons(200, { isEmailVerified: true }, "email is verified"));
});

const resendEmailVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id);
  if (!user) {
    throw new ApiErrors(400, "Use does not exists");
  }

  if (user.isEmailVerified) {
    throw new ApiErrors(400, "Email is already verified");
  }
  const { unHashToken, hasedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.emailVerificationToken = hasedToken;
  user.emailVeficationExpiry = tokenExpiry;

  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: EmailVerificationMailgenContent(
      user.username,
      `${req.protocol}://${req.get(
        "host"
      )}/api/v1/users/verify-email/${unHashToken}`
    ),
  });

  return res
    .staus(200)
    .json(new ApiRespons(200, {}, "Mail has been sent to your email ID"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies.refreshToken || req.body.refreshToken;
  if (incomingRefreshToken) {
    throw new ApiErrors(401, "Unauthorized access");
  }

  try {
    const decodedToken = jwt.verify(incomingRefreshToken, refreshTokenSecret);
    const user = await user.findById(decodedToken?._id);

    if (!user) {
      throw new ApiErrors(401, "Invalid refresh token");
    }

    if (incomingRefreshToken !== user?.refreshToken) {
      throw new ApiErrors(401, "Refresh token is expired");
    }

    const options = {
      httpOnly: true,
      secure: true,
    };

    const { accessToken, refreshToken: newRefreshToken } =
      await generateAccessAndRefreshTokens(user._id);
    user.refreshToken = newRefreshToken;
    await user.save();
    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newRefreshToken, options)
      .json(
        new ApiRespons(
          200,
          { accessToken, refreshToken: newRefreshToken },
          "Access token refresh"
        )
      );
  } catch (error) {
    throw new ApiErrors(401, "Invalid refresh token");
  }
});

const forgotPasswordRequest = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = User.findOne({ email });
  if (!user) {
    throw new ApiErrors(404, "User does not exists");
  }

  const { unHashToken, hasedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.forgotPasswordToken = hasedToken;
  user.forgotPasswordExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Password reset request",
    mailgenContent: ForgotPasswordMailgenContent(
      user.username,
      `${forgotPasswordRedirectUrl}/${unHashToken}`
    ),
  });

  return res
    .status(200)
    .json(
      new ApiRespons(200, {}, "Password reset mail has been sent your mail ID")
    );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
  const { resetToken } = req.params;
  const { newPassword } = req.body;

  let hasedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  const user = await User.findOne({
    forgotPasswordToken: hasedToken,
    forgotPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new ApiErrors(489, "Token is invalid or expired");
  }

  user.forgotPasswordExpiry = undefined;
  user.forgotPasswordToken = undefined;

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiRespons(200, {}, "Password reset successfully"));
});

const ChangeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldpassword, newPassword } = req.body;

  const user = User.findById(req.user?._id);
  const isPasswordValid = await user.isPasswordCorrect(oldpassword);
  if (!isPasswordValid) {
    throw new ApiErrors(400, "invalid old password");
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });
  return res
    .status(200)
    .json(new ApiRespons(200, {}, "Password changed successfully"));
});

export {
  registerUser,
  loginUserController,
  logoutUser,
  getCurrentUser,
  verifyEmail,
  resendEmailVerification,
  refreshAccessToken,
  forgotPasswordRequest,
  resetForgotPassword,
  ChangeCurrentPassword,
};
