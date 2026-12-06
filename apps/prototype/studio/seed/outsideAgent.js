import { progressProject } from "./progress.js";

export function outsideAgentProject() {
  const project = progressProject();
  return {
    ...project,
    chat: [
      ...project.chat,
      {
        kind: "outside",
        working: true,
        steps: [
          {
            told: "I am reading the video first, so I change only what the short needs.",
          },
          {
            text: "Reading the whole video",
            tool: "get_work",
            result: 'The work at revision 41, part "all", 18240 characters.',
            state: "Done",
          },
          {
            told: "I am capturing the page of the launch news, so the short can show the real headline.",
          },
          {
            text: "Capturing a web page",
            tool: "capture_page",
            result:
              'Page "Launch day" captured as asset "news", 1080 by 5120 pixels. A cookie or consent banner was hidden.',
            state: "Done",
          },
          {
            told: "Now I place the captions on the voice, with the product name in yellow.",
          },
          {
            text: "Adding captions",
            tool: "set_captions",
            result: "",
            state: "Running",
          },
        ],
      },
    ],
  };
}
