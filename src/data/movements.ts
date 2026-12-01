export interface Movement {
  id: string;
  number: string;
  title: string;
  /** Short title for compact phone cards */
  shortTitle: string;
  image: string;
  youtubeId: string;
  /** Start time in seconds */
  start: number;
}

export const movements: Movement[] = [
  { id: 'm4', number: '4', title: 'And the Glory of the Lord', shortTitle: 'And the glory', image: '/scores/01.png', youtubeId: 'vSup-1BBjr4', start: 0 },
  { id: 'm7', number: '7', title: 'And He Shall Purify', shortTitle: 'He shall purify', image: '/scores/02.png', youtubeId: 'VnIJjBgkAmw', start: 0 },
  { id: 'm8', number: '8', title: 'O Thou That Tellest Good Tidings to Zion', shortTitle: 'O thou that tellest', image: '/scores/03.png', youtubeId: '91Nv0m5SxUg', start: 214 },
  { id: 'm11', number: '11', title: 'For Unto Us a Child Is Born', shortTitle: 'For unto us', image: '/scores/04.png', youtubeId: 'To3u5SbK3v4', start: 0 },
  { id: 'm15', number: '15', title: 'Glory to God in the Highest', shortTitle: 'Glory to God', image: '/scores/05.png', youtubeId: 'WGBE13QNRss', start: 0 },
  { id: 'm18', number: '18', title: 'His Yoke Is Easy', shortTitle: 'His yoke', image: '/scores/06.png', youtubeId: 'mdIJYiOpxFs', start: 0 },
  { id: 'm19', number: '19', title: 'Behold the Lamb of God', shortTitle: 'Behold the Lamb', image: '/scores/07.png', youtubeId: '0JFhAO6nG3c', start: 0 },
  { id: 'm21', number: '21', title: 'Surely He Hath Borne Our Griefs', shortTitle: 'Surely', image: '/scores/08.png', youtubeId: 'Wi6zUC3Cenw', start: 0 },
  { id: 'm22', number: '22', title: 'And With His Stripes We Are Healed', shortTitle: 'With His stripes', image: '/scores/09.png', youtubeId: 'sZTL-BJ7Ggk', start: 0 },
  { id: 'm23', number: '23', title: 'All We Like Sheep Have Gone Astray', shortTitle: 'All we like sheep', image: '/scores/10.png', youtubeId: 'A94g1TFvuoQ', start: 0 },
  { id: 'm25', number: '25', title: 'He Trusted in God', shortTitle: 'He trusted', image: '/scores/11.png', youtubeId: 'xSfg3VpmqRs', start: 0 },
  { id: 'm30', number: '30', title: 'Lift Up Your Heads, O Ye Gates', shortTitle: 'Lift up your heads', image: '/scores/12.png', youtubeId: 'S-lbdfKAtyA', start: 0 },
  { id: 'm31', number: '31', title: 'Let All the Angels of God Worship Him', shortTitle: 'Let all the angels', image: '/scores/13.png', youtubeId: 'eH2FBV9YZEk', start: 0 },
  { id: 'm33', number: '33', title: 'The Lord Gave the Word', shortTitle: 'The Lord gave', image: '/scores/14.png', youtubeId: '2zRu0vTwXwU', start: 0 },
  { id: 'm35a', number: '35a', title: 'Their Sound Is Gone Out', shortTitle: 'Their sound', image: '/scores/15.png', youtubeId: 'e1KE3fS3BJI', start: 0 },
  { id: 'm37', number: '37', title: 'Let Us Break Their Bonds Asunder', shortTitle: 'Let us break', image: '/scores/16.png', youtubeId: 'I20jTd7pvgE', start: 0 },
  { id: 'm39', number: '39', title: 'Hallelujah', shortTitle: 'Hallelujah', image: '/scores/17.png', youtubeId: '0ulldKh96tI', start: 0 },
  { id: 'm41', number: '41', title: 'Since by Man Came Death', shortTitle: 'Since by man', image: '/scores/18.png', youtubeId: 'xUv-dMYYOaM', start: 0 },
  { id: 'm45', number: '45', title: 'But Thanks Be to God', shortTitle: 'But thanks', image: '/scores/19.png', youtubeId: 'cG0xm0CL5BY', start: 0 },
  { id: 'm47a', number: '47a', title: 'Worthy Is the Lamb That Was Slain', shortTitle: 'Worthy', image: '/scores/20.png', youtubeId: 'qaEnjN_29Dw', start: 0 },
  { id: 'm47b', number: '47b', title: 'Amen', shortTitle: 'Amen', image: '/scores/21.png', youtubeId: '63kCMsuIAsQ', start: 0 },
];

export const movementIds = movements.map((m) => m.id);
