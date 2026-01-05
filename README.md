# About
SinoScript is an interactive reader of premodern literary and religious text from the Sinosphere (China, Vietnam, Korea, Japan). It is inspired by Quran.com, a web application where user can listen to different recitations of the Quran, with dynamically highlighted text and quick translations of Arabic.
In its starting phase, SinoScript is focusing on the mock development of a reader for the Dao De Jing (China) and The Tale of Kieu (Vietnam). A brief demo video can be found below:

https://github.com/user-attachments/assets/26fe03ac-977d-480d-9c28-3873e1f04aa1

# Approach
In order for us to achieve the results in the mock demonstration, an audio (broken into chapters) of the Dao De Jing recitation is processed by an AI model (via ElevenLabs), returning a Forced Alignment file (each character and its timing inside the audio is stored inside a 'segment'). This file is then calibrated for better accuracy, then mapped onto the reader segment by segment. The highlighting effect is achieved via a common audio-text aligning technique using JavaScript.
<img width="1128" height="802" alt="image" src="https://github.com/user-attachments/assets/956e5740-ea22-4c76-ac39-38e7aeac849a" />

# Design
This is a summary of the project's scope.
<img width="1205" height="829" alt="image" src="https://github.com/user-attachments/assets/93a0f578-9fa4-4c2b-aeb2-e6bdb703af53" />


# Getting Started
To run this application:

```bash
npm install
npm run start
```

# Building For Production

To build this application for production:

```bash
npm run build
```

## Testing

This project uses [Vitest](https://vitest.dev/) for testing. You can run the tests with:

```bash
npm run test
```

## Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) for styling.
