'use strict'

// The four still poses share one 2 × 2 sheet. Portraits use the original artwork.
const sigiPoses = {
  dengar: 'Sigi mendengarkan dengan headset',
  baca: 'Sigi membaca buku',
  peluk: 'Sigi memeluk hati',
  semangat: 'Sigi mengedipkan mata dan mengangkat tangan'
}
function sigi(pose) {
  return `<span class="sigi pose pose-${pose}" role="img" aria-label="${sigiPoses[pose]}"></span>`
}
const chatAvatar = `<span class="avatar" aria-hidden="true">${sigi('dengar')}</span>`
function campus(pose) {
  return `<div class="scene campus">${sigi(pose)}</div>`
}

// Draw the greeting in jointed layers. The arm pivots behind the collar and
// the feet stay planted while Sigi leans, blinks and raises the shield.
const greeting = `<div class="scene campus greeting-scene">
  <svg class="sigi-wave" viewBox="85 55 1175 1075" role="img" aria-label="Sigi menyapa sambil mengangkat tangan dan membawa perisai" focusable="false">
    <defs>
      <linearGradient id="s-body" x2="0.94" y2=".35">
        <stop stop-color="#6298eb"/><stop offset=".46" stop-color="#badcff"/><stop offset="1" stop-color="#ad94ed"/>
      </linearGradient>
      <linearGradient id="s-white" x2=".3" y2="1">
        <stop stop-color="#fff"/><stop offset=".78" stop-color="#f5f4ff"/><stop offset="1" stop-color="#c9dfff"/>
      </linearGradient>
      <linearGradient id="s-hair" x2=".48" y2=".94">
        <stop stop-color="#e5f7ff"/><stop offset=".4" stop-color="#a7d6ff"/><stop offset="1" stop-color="#669eec"/>
      </linearGradient>
      <linearGradient id="s-curl" x2=".45" y2="1">
        <stop stop-color="#e4f7ff"/><stop offset="1" stop-color="#a4deff"/>
      </linearGradient>
      <linearGradient id="s-cape" x2="0.74" y2=".72">
        <stop stop-color="#55479f"/><stop offset=".55" stop-color="#7869d4"/><stop offset="1" stop-color="#b397f5"/>
      </linearGradient>
      <linearGradient id="s-scarf" x2=".15" y2="1">
        <stop stop-color="#dfcaff"/><stop offset=".6" stop-color="#ad8dec"/><stop offset="1" stop-color="#8771da"/>
      </linearGradient>
      <linearGradient id="s-edge" x2=".24" y2="1">
        <stop stop-color="#fff"/><stop offset=".28" stop-color="#ecebff"/><stop offset="1" stop-color="#a8b0ef"/>
      </linearGradient>
      <linearGradient id="s-shield" x2=".83" y2="1">
        <stop stop-color="#70bbef"/><stop offset=".53" stop-color="#467cc8"/><stop offset="1" stop-color="#8770db"/>
      </linearGradient>
      <linearGradient id="s-eye" x2=".15" y2="1">
        <stop stop-color="#202a5f"/><stop offset=".68" stop-color="#273774"/><stop offset="1" stop-color="#516cc1"/>
      </linearGradient>
      <linearGradient id="s-mouth" x2="0" y2="1">
        <stop stop-color="#ff809c"/><stop offset="1" stop-color="#ffa69f"/>
      </linearGradient>
      <g id="s-iris">
        <ellipse rx="43" ry="53" fill="url(#s-eye)"/>
        <path d="M-33 33Q-7-1 41 15A42 53 0 0 1-33 33" fill="#536dc5" opacity=".7"/>
        <ellipse cx="12" cy="-25" rx="14" ry="16" fill="white"/>
        <circle cx="-18" cy="20" r="5" fill="#afaef3"/>
      </g>
    </defs>
    <ellipse cx="622" cy="1045" rx="271" ry="29" fill="#746ac2" opacity=".2"/>
    <g class="s-cape">
      <path d="M733 919Q759 757 886 762Q983 818 1068 824C1121 828 1094 873 1055 906C1026 930 1028 980 953 957C887 931 892 1001 784 972Z" fill="url(#s-cape)" stroke="#514b9d" stroke-width="10"/>
      <path d="M851 795Q887 846 943 857C987 864 1033 824 1080 832Q962 817 892 766Z" fill="#d7b9ff" opacity=".46"/>
      <path d="M788 969Q861 988 899 953Q922 938 952 950Q991 964 1014 951Q918 919 872 810Z" fill="#554faf" opacity=".44"/>
    </g>
    <g stroke="#354d92" stroke-width="17" fill="url(#s-white)" stroke-linejoin="round">
      <path d="M485 908L614 916L564 1021Q551 1053 487 1044Q445 1040 458 995Z"/>
      <path d="M677 922L810 890L781 1016Q771 1055 703 1037Q679 1031 680 1003Z"/>
    </g>
    <path d="M480 947L580 968L570 985Q509 956 468 1023ZM685 952L798 905L784 958Q741 963 690 1017Z" fill="#5364bb" opacity=".19"/>
    <g class="s-lean">
      <g class="s-arm">
        <path d="M842 693C900 660 991 536 1054 542Q1087 543 1097 568C1159 581 1163 662 1105 696Q1007 759 901 776Q819 770 842 693Z" fill="url(#s-white)" stroke="#334c8f" stroke-width="18"/>
        <path d="M894 723Q1062 699 1134 626Q1136 662 1101 687Q986 759 894 769Z" fill="#b7c6fb" opacity=".43"/>
        <path d="M1091 567Q1075 564 1058 577Q1077 549 1091 567" fill="#9faedf"/>
        <path d="M984 595Q1027 555 1050 558" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="10"/>
      </g>
      <g class="s-rays" fill="#9588ec">
        <rect x="1073" y="346" width="29" height="89" rx="15" transform="rotate(21 1087 432)"/>
        <rect x="1127" y="379" width="29" height="90" rx="15" transform="rotate(53 1141 468)"/>
        <rect x="1151" y="460" width="28" height="56" rx="14" transform="rotate(80 1165 515)"/>
      </g>
      <path d="M393 692Q385 896 518 942C661 996 839 956 916 759L859 651Z" fill="url(#s-white)" stroke="#334d93" stroke-width="19"/>
      <path d="M502 936Q687 999 844 858Q728 983 509 857Z" fill="#bcd7ff"/>
      <path d="M515 874L612 848L723 890L789 839L865 861L903 764L521 743Z" fill="#7778ce" opacity=".23"/>
      <path d="M312 450C284 378 344 305 447 248Q535 198 652 218C721 140 821 194 797 290C952 337 1063 510 955 682C859 820 477 859 329 732Q206 624 312 450Z" fill="url(#s-body)" stroke="#314c90" stroke-width="20"/>
      <path d="M791 301Q1004 383 975 599Q971 385 758 313Z" fill="#e6cdff"/>
      <path d="M309 462Q266 563 316 694Q235 606 309 462Z" fill="#92c5ff"/>
      <path d="M464 438C563 358 712 320 822 401Q994 532 876 697Q818 748 679 763Q429 757 384 641Q361 534 464 438Z" fill="url(#s-white)"/>
      <path d="M476 432Q653 327 735 355Q670 461 553 423Z" fill="#8392d0" opacity=".35"/>
      <g class="s-tuft">
        <path d="M385 486C295 474 272 370 437 277Q536 208 648 231Q719 159 769 217C817 283 759 392 649 396Q513 385 385 486Z" fill="url(#s-hair)"/>
        <path d="M314 413Q324 339 434 280Q531 219 649 232L636 244Q435 215 314 413" fill="#ebfaff" opacity=".78"/>
        <path d="M453 410C533 353 671 361 704 267Q720 204 676 209Q738 167 774 227C817 312 726 408 605 397Q496 392 453 410Z" fill="url(#s-curl)"/>
      </g>
      <g fill="#344a8d">
        <path d="M484 496C478 479 512 446 536 459Q546 467 534 469Q508 474 488 496Z"/>
        <path class="s-brow" d="M775 439C755 432 798 410 821 446Q826 458 813 452Q796 441 775 439Z"/>
      </g>
      <g fill="#ff9faa" opacity=".53">
        <ellipse cx="489" cy="621" rx="34" ry="22"/><ellipse cx="861" cy="586" rx="34" ry="22"/>
      </g>
      <g transform="translate(554 568) rotate(-9)"><g class="s-blink"><use href="#s-iris"/></g></g>
      <g transform="translate(794 542) rotate(-12)">
        <g class="s-wink"><g class="s-blink"><use href="#s-iris"/></g></g>
        <path class="s-lid" d="M-35 6Q0-37 34 3" stroke="#293a79" fill="none" stroke-width="17" stroke-linecap="round"/>
      </g>
      <g class="s-smile">
        <path d="M630 591Q628 572 645 574Q684 577 715 566Q733 560 733 581C731 670 643 678 630 591" fill="#54407e"/>
        <path d="M636 617Q670 577 728 609Q719 650 689 653Q650 654 636 617Z" fill="url(#s-mouth)"/>
      </g>
      <path d="M445 679Q728 829 889 692Q934 735 918 784Q900 846 779 811Q723 923 650 813Q551 891 439 840Z" fill="url(#s-scarf)" stroke="#6858b3" stroke-width="13"/>
      <path d="M451 704Q684 854 902 715Q839 801 643 789Q500 759 451 704" fill="#e0c4ff" opacity=".57"/>
      <path d="M474 833Q579 817 670 766L657 812Q573 879 474 833M777 766Q882 794 919 760Q907 832 774 807Z" fill="#625abd" opacity=".55"/>
      <path d="M646 751Q651 733 704 717Q719 710 769 730C808 741 778 847 728 860Q645 845 646 751Z" fill="url(#s-edge)" stroke="#6b6ab7" stroke-width="10"/>
      <path d="M667 759Q676 741 713 733Q734 732 769 752Q774 813 726 839Q669 821 667 759Z" fill="url(#s-scarf)"/>
      <path d="M724 814C662 785 702 750 723 775C744 745 777 783 724 814Z" fill="#fff"/>
      <g class="s-guard">
        <path d="M260 663L365 630Q397 619 426 636Q486 667 555 687Q600 700 587 760Q553 949 411 1010Q384 1021 354 999Q224 898 226 721Q225 677 260 663Z" fill="url(#s-edge)" stroke="#334e94" stroke-width="19"/>
        <path d="M247 692Q392 621 420 652Q522 695 566 703" fill="none" stroke="#fff" stroke-width="8" opacity=".74"/>
        <path d="M284 698L371 670Q396 663 418 676Q478 703 526 714Q553 721 540 766Q510 901 405 961Q387 972 368 956Q266 873 265 728Q264 706 284 698" fill="url(#s-shield)"/>
        <path d="M315 739Q325 719 349 711" fill="none" stroke="#c1e3ff" stroke-linecap="round" stroke-width="16"/>
        <circle cx="303" cy="761" r="7" fill="#e0eeff"/>
        <path d="M530 718Q517 733 478 730Q448 727 411 738C392 744 400 759 415 755L439 750Q413 763 398 783C392 795 405 800 414 790Q431 772 455 766Q433 779 418 796C413 809 427 813 435 803Q450 787 474 780C440 798 449 816 466 805Q478 796 501 791Q550 781 544 730Z" fill="#fcfbff"/>
        <path d="M301 861Q334 820 364 803C377 795 386 806 374 820L360 836Q363 852 419 826C441 815 446 830 427 843L395 861Q415 859 447 834C461 823 474 833 460 848Q426 894 387 897L347 898Q330 899 319 909Z" fill="#fcfbff"/>
        <path d="M205 828Q214 778 267 784C337 791 316 905 258 907Q194 907 205 828Z" fill="url(#s-white)" stroke="#354f94" stroke-width="17"/>
        <path d="M215 844Q255 895 302 844Q293 901 252 897Q220 896 215 844Z" fill="#d9deff"/>
      </g>
    </g>
  </svg>
  <span class="sigi-hi" aria-hidden="true">Hai!</span>
  <button type="button" class="motion-button" data-action="toggleMotion" aria-label="Jeda animasi Sigi" title="Jeda animasi Sigi">
    <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
      <path class="pause-mark" d="M5 3h3.5v14H5ZM12 3h3.5v14H12Z"/>
      <path class="play-mark" d="M5 2L18 10 5 18Z"/>
    </svg>
  </button>
</div>`

let motionPaused = false
function syncMotion() {
  const scene = qs('.greeting-scene')
  if (!scene?.querySelector) return
  const button = scene.querySelector('.motion-button')
  const action = motionPaused ? 'Putar animasi Sigi' : 'Jeda animasi Sigi'
  scene.classList.toggle('paused', motionPaused)
  button.setAttribute('aria-label', action)
  button.title = action
}
actions.toggleMotion = () => {
  motionPaused = !motionPaused
  syncMotion()
}
