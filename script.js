$(function() { // odpala sie jak strona calkowicie zaladowana

  function makeTaskInteractive($task) { // funkcja daje interaktywne rzeczy dla pojedynczego zadania
    // resizable
    $task.resizable({ // mozna zmieniac rozmiar
      handles: "se", // uchwyt w prawym dolnym rogu
      minHeight: 40, // minimalna wysokosc
      minWidth: 120  // minimalna szerokosc
    });
    $task.on('dblclick', function() { // podwojny klik = edycja tekstu
      const $t = $(this); // bierze aktualny element
      const cur = $t.text(); // pobiera obecny tekst
      const newText = prompt("Edytuj zadanie:", cur); // wyskakuje okienko edycji
      if (newText === null) return; // kliknales anuluj = nic nie rob
      $t.text(newText.trim() || cur); // ustaw nowy tekst albo zostaw stary
    });

    // mały przycisk do usuwania (opcjonalny, dynamiczny)
    if ($task.find('.remove-btn').length === 0) { // tylko jak jeszcze nie ma przycisku
      const $btn = $('<button class="remove-btn" title="Usuń" aria-label="Usuń">✕</button>'); // tworz przycisk
      $btn.css({ // nadajemy styl
        position: 'absolute', // absolutne pozycjonowanie
        right: '6px', // 6px od prawej
        top: '6px', // 6px od gory
        padding: '2px 6px', // padding
        'font-size': '12px', // maly font
        'line-height': '1', // linia
      });
      $btn.on('click', function(e){ // klik w przycisk = usun zadanie
        e.stopPropagation(); // zatrzymaj propagacje eventu
        $task.fadeOut(150, function(){ $(this).remove(); }); // fade out i usun element
      });
      $task.append($btn); // dodaj przycisk do zadania
    }
  }

  /* -----------------------
     init dialog
     ----------------------- */
  $("#taskDialog").dialog({ // inicjalizacja okna dialogowego
    autoOpen: false, // nie otwieraj od razu
    modal: true, // blokuje reszte strony
    width: 400, // szerokosc okna
    buttons: { // przyciski w dialogu
      "Dodaj": function() { // klik w Dodaj
        const text = $("#taskText").val().trim(); // pobierz input
        if (text) { // jak cos wpisane
          const $task = $('<div class="task"></div>').text(text); // tworz nowe zadanie
          makeTaskInteractive($task); // dodaj interaktywnosc
          // wstaw do pierwszej kolumny (Do zrobienia)
          $('.column[data-col="todo"] .task-list').append($task); // dodaj do todo
          $("#taskText").val(''); // wyczysc input
          // odśwież selectable (jeśli włączone)
          enableSelectableForAll(); // wlacz selectable
        }
        $(this).dialog("close"); // zamknij okno
      },
      "Anuluj": function() { // klik w Anuluj
        $(this).dialog("close"); // zamknij okno
      }
    },
    open: function() { // przy otwarciu dialogu
      $("#taskText").val('').focus(); // czysc input i focus
    }
  });

  $("#addTaskBtn").on('click', function() { // klik w przycisk dodawania zadania
    $("#taskDialog").dialog("open"); // otworz dialog
  });

  /* -----------------------
     sortable (drag & drop)
     ----------------------- */

  // funkcja włączająca selectable (używana też po create)
  function enableSelectableForAll() { // wlaczanie selectable dla wszystkich list
    $(".task-list").each(function() { // dla kazdej listy
      // jeśli już ma selectable, to włącz
      if ($(this).data('selectable-initialized')) { // juz byla init
        $(this).selectable("enable"); // wlacz
      } else { // init pierwszy raz
        // inicjalizuj selectable tylko raz
        $(this).selectable({
          filter: ".task", // tylko zadania
          cancel: ".ui-resizable-handle, .remove-btn", // uchwyty i przyciski nie zaznaczaj
          // aby kliknięcie nie powodowało dziwnych efektów
        });
        $(this).data('selectable-initialized', true); // ustaw flage ze init zrobione
      }
    });
  }

  // initialize sortable — używamy cancel aby uchwyty resizable nie zaczynały sortowania
  $(".task-list").sortable({ // wlacz drag & drop dla zadan
    connectWith: ".task-list", // mozna miedzy kolumnami
    placeholder: "ui-state-highlight", // pokazuje gdzie drop
    items: "> .task", // tylko zadania sa sortowalne
    cancel: ".ui-resizable-handle, .remove-btn, input, textarea", // uchwyty, przyciski, inputy nie ruszaja
    start: function(event, ui) { // start drag
      // podczas sortowania wyłączamy selectable żeby nie kolidowało
      $(".task-list").each(function() { 
        if ($(this).data('selectable-initialized')) $(this).selectable("disable"); 
      });
      // dodajemy klasy pomocnicze
      ui.item.addClass('dragging'); // dodaj klase dragging
    },
    stop: function(event, ui) { // koniec drag
      // po zakończeniu sortowania włączamy selectable z powrotem
      $(".task-list").each(function() { 
        if ($(this).data('selectable-initialized')) $(this).selectable("enable"); 
      });
      ui.item.removeClass('dragging'); // usun klase dragging
    }
  }).disableSelection(); // nie zaznaczaj tekstu podczas drag

  /* -----------------------
     inicjalizacja przykładowych zadań
     ----------------------- */
  const sampleTasks = [ // przykładowe zadania startowe
    "Zrobic projekt JQuery UI",
    "Pobawic sie z kotem",
    "Posprzątać pokój",
    "Wymienic olej w motorze",
    "Przygotowac prezentacje"
  ];

  sampleTasks.forEach(t => { // dla kazdego zadania
    const $task = $('<div class="task"></div>').text(t); // tworz zadanie
    makeTaskInteractive($task); // dodaj interaktywnosc
    $('.column[data-col="todo"] .task-list').append($task); // wstaw do todo
  });

  // włącz selectable (raz)
  enableSelectableForAll(); // wlacz selectable

  /* -----------------------
     localStorage: save / load / clear
     ----------------------- */
  function saveBoard() { // zapis do localStorage
    const state = []; // tu trzymamy stan
    $(".column").each(function() { // dla kazdej kolumny
      const colKey = $(this).data('col') || $(this).find('h3').text().trim(); // nazwa kolumny
      const arr = [];
      $(this).find(".task").each(function() { // dla kazdego zadania
        const txt = $(this).clone()           // clone żeby usunąć przycisk i resizable data
                         .children('.remove-btn').remove().end()
                         .text().trim(); // pobierz tekst
        const w = $(this).width(); // szerokosc
        const h = $(this).height(); // wysokosc
        arr.push({ text: txt, width: w, height: h }); // dodajemy zadanie do tablicy
      });
      state.push({ col: colKey, tasks: arr }); // dodaj kolumne do stanu
    });
    localStorage.setItem('kanban_state_v1', JSON.stringify(state)); // zapis JSON do localStorage
    alert("Zapisano stan tablicy (localStorage)."); // komunikat
  }

  function loadBoard() { // wczytanie z localStorage
    const raw = localStorage.getItem('kanban_state_v1'); // pobierz zapis
    if(!raw) { alert("Brak zapisanego stanu w localStorage."); return; } // brak zapisu
    try {
      const state = JSON.parse(raw); // parsowanie JSON
      // czyść obecne
      $(".task-list").empty(); // wyczysc wszystkie listy
      state.forEach(c => { // dla kazdej kolumny w zapisie
        const selector = `.column[data-col="${c.col}"] .task-list`; // selector listy
        const $list = $(selector); // element listy
        if($list.length === 0) return; // ignoruj nieznane kolumny
        c.tasks.forEach(t => { // dla kazdego zadania
          const $task = $('<div class="task"></div>').text(t.text); // tworz zadanie
          makeTaskInteractive($task); // dodaj interaktywnosc
          $list.append($task); // wstaw do listy
          if(t.width) $task.width(t.width); // przywroc szerokosc
          if(t.height) $task.height(t.height); // przywroc wysokosc
        });
      });
      // re-enable selectable for new items
      enableSelectableForAll(); // wlacz selectable dla nowych
      alert("Wczytano stan tablicy (localStorage)."); // komunikat
    } catch(e) {
      console.error(e); // blad w konsoli
      alert("Błąd wczytywania stanu."); // komunikat o bledzie
    }
  }

  $('#saveBtn').on('click', saveBoard); // klik w save
  $('#loadBtn').on('click', loadBoard); // klik w load
  $('#clearBtn').on('click', function() { // klik w clear
    if(confirm("Usunąć zapis z localStorage?")) { // pytanie
      localStorage.removeItem('kanban_state_v1'); // usun zapis
      alert("Usunięto zapis."); // komunikat
    }
  });

  /* -----------------------
     drobne UX: double-click na kolumnie aby zwijać
     ----------------------- */
  $("#kanban").on('click', '.column h3', function() { // klik w naglowek kolumny
    $(this).next(".task-list").slideToggle(180); // zwijaj/rozwijaj liste
  });

}); // koniec $(function)
