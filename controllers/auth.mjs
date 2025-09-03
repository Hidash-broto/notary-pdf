import User from "../model/user.mjs";
import bcrypt from "bcryptjs";
import jwt from 'jsonwebtoken'

export const signup = async (req, res) => {
    try {
        const { email = '', password = '' } = req.body;
        if (!email || !password) {
            console.log('email and password is missing');
            return res.status(401).json({ message: 'Email and Password is missing' });
        }
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('user exist');
            return res.status(402).json({ message: 'User exist' });
        }
        const hashedPassword = bcrypt.hashSync(password.toString(), 8);
        console.log(hashedPassword);
        const newUser = new User({ email, password: hashedPassword });
        await newUser.save();
        const token = jwt.sign({ userId: newUser._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION });
        res.status(200).json({ message: "User created successfully", token });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const login = async (req, res) => {
    try {
        const { email = '', password = '' } = req.body;
        if (!email || !password) {
            console.log('email and password required')
            return res.status(401).json({ message: 'Email and Password required' })
        }
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" })
        }
        const isCorrectPassword = await bcrypt.compare(password, user.password);
        if (!isCorrectPassword) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION });
        res.status(200).json({ message: "Login successful", token });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal server error" });
    }
}