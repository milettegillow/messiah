export interface Movement {
  id: string;
  number: string;
  title: string;
  image: string;
  youtubeId: string;
  /** Start time in seconds */
  start: number;
}

export const movements: Movement[] = [
  { id: 'm4', number: '4', title: 'And the Glory of the Lord', image: '/scores/01.png', youtubeId: 'vSup-1BBjr4', start: 0 },
  { id: 'm7', number: '7', title: 'And He Shall Purify', image: '/scores/02.png', youtubeId: 'VnIJjBgkAmw', start: 0 },
  { id: 'm8', number: '8', title: 'O Thou That Tellest Good Tidings to Zion', image: '/scores/03.png', youtubeId: '91Nv0m5SxUg', start: 214 },
  { id: 'm11', number: '11', title: 'For Unto Us a Child Is Born', image: '/scores/04.png', youtubeId: 'To3u5SbK3v4', start: 0 },
  { id: 'm15', number: '15', title: 'Glory to God in the Highest', image: '/scores/05.png', youtubeId: 'WGBE13QNRss', start: 0 },
  { id: 'm18', number: '18', title: 'His Yoke Is Easy', image: '/scores/06.png', youtubeId: 'mdIJYiOpxFs', start: 0 },
  { id: 'm19', number: '19', title: 'Behold the Lamb of God', image: '/scores/07.png', youtubeId: '0JFhAO6nG3c', start: 0 },
  { id: 'm21', number: '21', title: 'Surely He Hath Borne Our Griefs', image: '/scores/08.png', youtubeId: 'Wi6zUC3Cenw', start: 0 },
  { id: 'm22', number: '22', title: 'And With His Stripes We Are Healed', image: '/scores/09.png', youtubeId: 'sZTL-BJ7Ggk', start: 0 },
  { id: 'm23', number: '23', title: 'All We Like Sheep Have Gone Astray', image: '/scores/10.png', youtubeId: 'A94g1TFvuoQ', start: 0 },
  { id: 'm25', number: '25', title: 'He Trusted in God', image: '/scores/11.png', youtubeId: 'xSfg3VpmqRs', start: 0 },
  { id: 'm30', number: '30', title: 'Lift Up Your Heads, O Ye Gates', image: '/scores/12.png', youtubeId: 'S-lbdfKAtyA', start: 0 },
  { id: 'm31', number: '31', title: 'Let All the Angels of God Worship Him', image: '/scores/13.png', youtubeId: 'eH2FBV9YZEk', start: 0 },
  { id: 'm33', number: '33', title: 'The Lord Gave the Word', image: '/scores/14.png', youtubeId: '2zRu0vTwXwU', start: 0 },
  { id: 'm35a', number: '35a', title: 'Their Sound Is Gone Out', image: '/scores/15.png', youtubeId: 'e1KE3fS3BJI', start: 0 },
  { id: 'm37', number: '37', title: 'Let Us Break Their Bonds Asunder', image: '/scores/16.png', youtubeId: 'I20jTd7pvgE', start: 0 },
  { id: 'm39', number: '39', title: 'Hallelujah', image: '/scores/17.png', youtubeId: '0ulldKh96tI', start: 0 },
  { id: 'm41', number: '41', title: 'Since by Man Came Death', image: '/scores/18.png', youtubeId: 'xUv-dMYYOaM', start: 0 },
  { id: 'm45', number: '45', title: 'But Thanks Be to God', image: '/scores/19.png', youtubeId: 'cG0xm0CL5BY', start: 0 },
  { id: 'm47a', number: '47a', title: 'Worthy Is the Lamb That Was Slain', image: '/scores/20.png', youtubeId: 'qaEnjN_29Dw', start: 0 },
  { id: 'm47b', number: '47b', title: 'Amen', image: '/scores/21.png', youtubeId: '63kCMsuIAsQ', start: 0 },
];

export const movementIds = movements.map((m) => m.id);
